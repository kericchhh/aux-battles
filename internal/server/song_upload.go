package server

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"math"
	"mime"
	"mime/multipart"
	"net/http"
	"os/exec"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/kericchhh/aux-battles/internal/media"
)

const (
	maxSongFileBytes = 30 << 20
	maxSongBodyBytes = 31 << 20
	minClipSeconds   = 12

	maxSongFieldBytes = 4 << 10
	maxSongParts      = 100

	maxSongTextRunes  = 255
	maxSongGenreRunes = 50
)

var songFields = map[string]bool{"title": true, "artist": true, "genre": true, "clipStartSeconds": true}

var (
	errInvalidMP3        = errors.New("upload a valid MP3 file")
	errInvalidSongFields = errors.New("invalid song fields")
	errSongFileRequired  = errors.New("one song file is required")
)

func receiveSongUpload(store media.Store, w http.ResponseWriter, r *http.Request) (validatedSongUpload, int, error) {
	parts, status, err := openSongMultipart(w, r)
	if err != nil {
		return validatedSongUpload{}, status, err
	}
	form := songForm{store: store, fields: make(map[string]string, len(songFields))}
	keepFile := false
	defer func() {
		if form.path != "" && !keepFile {
			_ = store.RemoveInput(form.path)
		}
	}()
	if status, err := form.readParts(parts); err != nil {
		return validatedSongUpload{}, status, err
	}
	upload, status, err := validateSongForm(r.Context(), form)
	if err != nil {
		return validatedSongUpload{}, status, err
	}
	keepFile = true
	return upload, 0, nil
}

func openSongMultipart(w http.ResponseWriter, r *http.Request) (*multipart.Reader, int, error) {
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "multipart/form-data" {
		return nil, http.StatusUnsupportedMediaType, errors.New("expected multipart/form-data")
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxSongBodyBytes)
	parts, err := r.MultipartReader()
	if err != nil {
		return nil, http.StatusBadRequest, errors.New("invalid multipart body")
	}
	return parts, 0, nil
}

type songForm struct {
	store  media.Store
	path   string
	fields map[string]string
}

func (f *songForm) readParts(parts *multipart.Reader) (int, error) {
	for count := 1; ; count++ {
		part, err := parts.NextPart()
		if errors.Is(err, io.EOF) {
			return 0, nil
		}
		if err != nil {
			return uploadReadError(err)
		}
		if count > maxSongParts {
			return http.StatusBadRequest, errors.New("too many multipart parts")
		}
		if status, err := f.readPart(part); err != nil {
			return status, err
		}
	}
}

func (f *songForm) readPart(part *multipart.Part) (int, error) {
	name := part.FormName()
	switch {
	case name == "":
		return 0, nil
	case part.FileName() != "":
		return f.saveSong(name, part)
	case songFields[name]:
		return f.readField(name, part)
	}
	return 0, nil
}

func (f *songForm) saveSong(name string, part io.Reader) (int, error) {
	if name != "song" || f.path != "" {
		return http.StatusBadRequest, errSongFileRequired
	}
	var status int
	var err error
	f.path, status, err = saveSongPart(f.store, part)
	return status, err
}

func (f *songForm) readField(name string, part io.Reader) (int, error) {
	if _, ok := f.fields[name]; ok {
		return http.StatusBadRequest, errInvalidSongFields
	}
	value, err := io.ReadAll(io.LimitReader(part, maxSongFieldBytes+1))
	if err != nil {
		return uploadReadError(err)
	}
	if len(value) > maxSongFieldBytes {
		return http.StatusBadRequest, errInvalidSongFields
	}
	f.fields[name] = strings.TrimSpace(string(value))
	return 0, nil
}

func validateSongForm(ctx context.Context, form songForm) (validatedSongUpload, int, error) {
	if form.path == "" {
		return validatedSongUpload{}, http.StatusBadRequest, errSongFileRequired
	}
	upload, err := songDetailsFromFields(form.fields)
	if err != nil {
		return validatedSongUpload{}, http.StatusBadRequest, err
	}
	duration, status, err := songDuration(ctx, form.path, upload.ClipStartSeconds)
	if err != nil {
		return validatedSongUpload{}, status, err
	}
	upload.Path = form.path
	upload.DurationSeconds = int32(math.Max(1, math.Round(duration)))
	return upload, 0, nil
}

func songDetailsFromFields(fields map[string]string) (validatedSongUpload, error) {
	title, artist, genre := fields["title"], fields["artist"], fields["genre"]
	clipText, clipOK := fields["clipStartSeconds"]
	if !clipOK || !validSongDetails(title, artist, genre) {
		return validatedSongUpload{}, errInvalidSongFields
	}
	clipStart, err := strconv.ParseFloat(clipText, 64)
	if err != nil || math.IsNaN(clipStart) || math.IsInf(clipStart, 0) || clipStart < 0 {
		return validatedSongUpload{}, errors.New("invalid clip start")
	}
	return validatedSongUpload{Title: title, Artist: artist, Genre: genre, ClipStartSeconds: clipStart}, nil
}

func songDuration(ctx context.Context, path string, clipStart float64) (float64, int, error) {
	duration, err := probeMP3Duration(ctx, path)
	if errors.Is(err, errInvalidMP3) {
		return 0, http.StatusBadRequest, err
	}
	if err != nil {
		return 0, http.StatusInternalServerError, fmt.Errorf("inspect uploaded file: %w", err)
	}
	if duration-clipStart+0.05 < minClipSeconds {
		return 0, http.StatusBadRequest, errors.New("selected clip must contain 12 seconds of audio")
	}
	if duration > math.MaxInt32 {
		return 0, http.StatusBadRequest, errInvalidMP3
	}
	return duration, 0, nil
}

func saveSongPart(store media.Store, part io.Reader) (string, int, error) {
	target, err := store.CreateInput()
	if err != nil {
		return "", http.StatusInternalServerError, err
	}
	path := target.Name()
	source := &readErrorRecorder{r: io.LimitReader(part, maxSongFileBytes+1)}
	written, err := io.Copy(target, source)
	if err == nil {
		err = target.Sync()
	}
	if closeErr := target.Close(); err == nil {
		err = closeErr
	}
	switch {
	case source.err != nil:
		status, readErr := uploadReadError(source.err)
		return path, status, readErr
	case err != nil:
		return path, http.StatusInternalServerError, fmt.Errorf("save uploaded file: %w", err)
	case written == 0:
		return path, http.StatusBadRequest, errors.New("song file is empty")
	case written > maxSongFileBytes:
		return path, http.StatusRequestEntityTooLarge, errors.New("song file is too large")
	}
	return path, 0, nil
}

type readErrorRecorder struct {
	r   io.Reader
	err error
}

func (r *readErrorRecorder) Read(p []byte) (int, error) {
	n, err := r.r.Read(p)
	if err != nil && !errors.Is(err, io.EOF) {
		r.err = err
	}
	return n, err
}

func uploadReadError(err error) (int, error) {
	var sizeErr *http.MaxBytesError
	if errors.As(err, &sizeErr) {
		return http.StatusRequestEntityTooLarge, errors.New("request body too large")
	}
	return http.StatusBadRequest, errors.New("invalid multipart body")
}

func validSongDetails(title, artist, genre string) bool {
	return validSongField(title, maxSongTextRunes) && validSongField(artist, maxSongTextRunes) && validSongField(genre, maxSongGenreRunes)
}

func validSongField(value string, maxRunes int) bool {
	if !utf8.ValidString(value) || strings.ContainsRune(value, '\x00') {
		return false
	}
	count := utf8.RuneCountInString(value)
	return count > 0 && count <= maxRunes
}

type mp3Probe struct {
	Format struct {
		Duration   string `json:"duration"`
		FormatName string `json:"format_name"`
	} `json:"format"`
	Streams []struct {
		CodecType string `json:"codec_type"`
		CodecName string `json:"codec_name"`
	} `json:"streams"`
}

func probeMP3Duration(ctx context.Context, path string) (float64, error) {
	output, err := runFFprobe(ctx, path)
	if err != nil {
		return 0, err
	}
	var probe mp3Probe
	if err := json.Unmarshal(output, &probe); err != nil {
		return 0, errInvalidMP3
	}
	duration, err := strconv.ParseFloat(probe.Format.Duration, 64)
	if err != nil || math.IsNaN(duration) || math.IsInf(duration, 0) || duration <= 0 || !probe.isMP3() {
		return 0, errInvalidMP3
	}
	return duration, nil
}

func runFFprobe(ctx context.Context, path string) ([]byte, error) {
	probeCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	output, err := exec.CommandContext(probeCtx, "ffprobe", "-v", "error",
		"-show_entries", "format=duration,format_name:stream=codec_type,codec_name",
		"-of", "json", path).Output()
	var exitErr *exec.ExitError
	if errors.As(err, &exitErr) {
		return nil, errInvalidMP3
	}
	return output, err
}

func (p mp3Probe) isMP3() bool {
	if !slices.Contains(strings.Split(p.Format.FormatName, ","), "mp3") {
		return false
	}
	for _, stream := range p.Streams {
		if stream.CodecType == "audio" && stream.CodecName == "mp3" {
			return true
		}
	}
	return false
}
