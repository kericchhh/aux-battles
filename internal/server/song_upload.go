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

type uploadError struct {
	status  int
	message string
}

func (e *uploadError) Error() string { return e.message }

func badUpload(message string) error { return &uploadError{http.StatusBadRequest, message} }

var (
	errInvalidMP3        = badUpload("upload a valid MP3 file")
	errInvalidSongFields = badUpload("invalid song fields")
	errSongFileRequired  = badUpload("one song file is required")
	errMultipartBody     = badUpload("invalid multipart body")
	errBodyTooLarge      = &uploadError{http.StatusRequestEntityTooLarge, "request body too large"}
)

func receiveSongUpload(store media.Store, w http.ResponseWriter, r *http.Request) (validatedSongUpload, int, error) {
	form := songForm{store: store, fields: make(map[string]string, len(songFields))}
	upload, err := form.receive(w, r)
	if form.path != "" && err != nil {
		_ = store.RemoveInput(form.path)
	}
	var failure *uploadError
	switch {
	case errors.As(err, &failure):
		return validatedSongUpload{}, failure.status, err
	case err != nil:
		return validatedSongUpload{}, http.StatusInternalServerError, err
	}
	return upload, 0, nil
}

type songForm struct {
	store  media.Store
	path   string
	fields map[string]string
}

func (f *songForm) receive(w http.ResponseWriter, r *http.Request) (validatedSongUpload, error) {
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "multipart/form-data" {
		return validatedSongUpload{}, &uploadError{http.StatusUnsupportedMediaType, "expected multipart/form-data"}
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxSongBodyBytes)
	parts, err := r.MultipartReader()
	if err != nil {
		return validatedSongUpload{}, errMultipartBody
	}
	if err := f.readParts(parts); err != nil {
		return validatedSongUpload{}, err
	}
	if f.path == "" {
		return validatedSongUpload{}, errSongFileRequired
	}
	upload, err := songDetailsFromFields(f.fields)
	if err != nil {
		return upload, err
	}
	duration, err := songDuration(r.Context(), f.path, upload.ClipStartSeconds)
	upload.Path = f.path
	upload.DurationSeconds = int32(math.Max(1, math.Round(duration)))
	return upload, err
}

func (f *songForm) readParts(parts *multipart.Reader) error {
	for count := 1; ; count++ {
		part, err := parts.NextPart()
		if errors.Is(err, io.EOF) {
			return nil
		}
		if err != nil {
			return uploadReadError(err)
		}
		if count > maxSongParts {
			return badUpload("too many multipart parts")
		}
		if err := f.readPart(part); err != nil {
			return err
		}
	}
}

func (f *songForm) readPart(part *multipart.Part) error {
	name := part.FormName()
	switch {
	case name == "":
		return nil
	case part.FileName() != "":
		if name != "song" || f.path != "" {
			return errSongFileRequired
		}
		var err error
		f.path, err = saveSongPart(f.store, part)
		return err
	case songFields[name]:
		return f.readField(name, part)
	}
	return nil
}

func (f *songForm) readField(name string, part io.Reader) error {
	if _, ok := f.fields[name]; ok {
		return errInvalidSongFields
	}
	value, err := io.ReadAll(io.LimitReader(part, maxSongFieldBytes+1))
	if err != nil {
		return uploadReadError(err)
	}
	if len(value) > maxSongFieldBytes {
		return errInvalidSongFields
	}
	f.fields[name] = strings.TrimSpace(string(value))
	return nil
}

func songDetailsFromFields(fields map[string]string) (validatedSongUpload, error) {
	title, artist, genre := fields["title"], fields["artist"], fields["genre"]
	clipText, clipOK := fields["clipStartSeconds"]
	if !clipOK || !validSongDetails(title, artist, genre) {
		return validatedSongUpload{}, errInvalidSongFields
	}
	clipStart, err := strconv.ParseFloat(clipText, 64)
	if err != nil || math.IsNaN(clipStart) || math.IsInf(clipStart, 0) || clipStart < 0 {
		return validatedSongUpload{}, badUpload("invalid clip start")
	}
	return validatedSongUpload{Title: title, Artist: artist, Genre: genre, ClipStartSeconds: clipStart}, nil
}

func songDuration(ctx context.Context, path string, clipStart float64) (float64, error) {
	duration, err := probeMP3Duration(ctx, path)
	switch {
	case errors.Is(err, errInvalidMP3):
		return 0, err
	case err != nil:
		return 0, fmt.Errorf("inspect uploaded file: %w", err)
	case duration-clipStart+0.05 < minClipSeconds:
		return 0, badUpload("selected clip must contain 12 seconds of audio")
	case duration > math.MaxInt32:
		return 0, errInvalidMP3
	}
	return duration, nil
}

func saveSongPart(store media.Store, part io.Reader) (string, error) {
	target, err := store.CreateInput()
	if err != nil {
		return "", err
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
		return path, uploadReadError(source.err)
	case err != nil:
		return path, fmt.Errorf("save uploaded file: %w", err)
	case written == 0:
		return path, badUpload("song file is empty")
	case written > maxSongFileBytes:
		return path, &uploadError{http.StatusRequestEntityTooLarge, "song file is too large"}
	}
	return path, nil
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

func uploadReadError(err error) error {
	var sizeErr *http.MaxBytesError
	if errors.As(err, &sizeErr) {
		return errBodyTooLarge
	}
	return errMultipartBody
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
