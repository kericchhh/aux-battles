package battle

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/kericchhh/aux-battles/internal/dbgen"
	"github.com/kericchhh/aux-battles/internal/media"
)

const MaxRounds = 7

type Service struct {
	pool  *pgxpool.Pool
	media media.Store
}

func New(pool *pgxpool.Pool, store media.Store) *Service { return &Service{pool: pool, media: store} }

func (s *Service) Create(ctx context.Context, userID pgtype.UUID, rounds, guessSeconds int32) (pgtype.UUID, error) {
	return s.create(ctx, userID, rounds, guessSeconds, newInviteCode)
}

func (s *Service) create(ctx context.Context, userID pgtype.UUID, rounds, guessSeconds int32, generate func() (string, error)) (pgtype.UUID, error) {
	if rounds < 1 || rounds > MaxRounds {
		return pgtype.UUID{}, invalidInput("rounds must be between 1 and 7")
	}
	if guessSeconds != 0 && guessSeconds != 15 && guessSeconds != 30 {
		return pgtype.UUID{}, invalidInput("guessSeconds must be 15, 30 or null")
	}
	q := dbgen.New(s.pool)
	for range 5 {
		code, err := generate()
		if err != nil {
			return pgtype.UUID{}, fmt.Errorf("generate battle invite: %w", err)
		}
		id, err := q.CreateBattle(ctx, dbgen.CreateBattleParams{HostID: userID, InviteCode: code, RoundCount: rounds,
			GuessSeconds: pgtype.Int4{Int32: guessSeconds, Valid: guessSeconds != 0}})
		if errors.Is(err, pgx.ErrNoRows) {
			continue
		}
		if err != nil {
			return pgtype.UUID{}, fmt.Errorf("create battle: %w", err)
		}
		return id, nil
	}
	return pgtype.UUID{}, ErrInviteExhausted
}

func newInviteCode() (string, error) {
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	var code [6]byte
	for i := range code {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(alphabet))))
		if err != nil {
			return "", err
		}
		code[i] = alphabet[n.Int64()]
	}
	return string(code[:]), nil
}

func (s *Service) Join(ctx context.Context, userID pgtype.UUID, code string) (pgtype.UUID, error) {
	code = strings.ToUpper(strings.TrimSpace(code))
	if !validInviteCode(code) {
		return pgtype.UUID{}, invalidInput("invite code must contain six letters or digits")
	}
	var id pgtype.UUID
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		var err error
		id, err = joinBattle(ctx, dbgen.New(tx), userID, code)
		return err
	})
	if err != nil {
		return pgtype.UUID{}, err
	}
	return id, nil
}

func validInviteCode(code string) bool {
	return len(code) == 6 && strings.IndexFunc(code, func(r rune) bool { return (r < 'A' || r > 'Z') && (r < '0' || r > '9') }) < 0
}

func joinBattle(ctx context.Context, q *dbgen.Queries, userID pgtype.UUID, code string) (pgtype.UUID, error) {
	id, err := q.GetBattleByInvite(ctx, code)
	if errors.Is(err, pgx.ErrNoRows) {
		return id, ErrNotFound
	}
	if err != nil {
		return id, fmt.Errorf("find battle invite: %w", err)
	}
	joined, err := q.JoinBattle(ctx, dbgen.JoinBattleParams{ID: id, UserID: userID})
	if errors.Is(err, pgx.ErrNoRows) {
		return id, ErrUnavailable
	}
	if err != nil {
		return id, fmt.Errorf("claim battle guest slot: %w", err)
	}
	count, err := q.CreateBattleRounds(ctx, dbgen.CreateBattleRoundsParams{BattleID: id, RoundCount: joined.RoundCount})
	if err != nil {
		return id, fmt.Errorf("create battle rounds: %w", err)
	}
	if count != int64(joined.RoundCount) {
		return id, fmt.Errorf("created %d battle rounds, expected %d", count, joined.RoundCount)
	}
	return id, nil
}

type View struct {
	ID                   string        `json:"id"`
	Status               Status        `json:"status"`
	InviteCode           string        `json:"inviteCode"`
	CurrentRound         int32         `json:"currentRound"`
	Rounds               int32         `json:"rounds"`
	GuessSeconds         *int32        `json:"guessSeconds"`
	Me                   Player        `json:"me"`
	Opponent             *Player       `json:"opponent"`
	OpponentJoined       bool          `json:"opponentJoined"`
	MyLineupLocked       bool          `json:"myLineupLocked"`
	OpponentLineupLocked bool          `json:"opponentLineupLocked"`
	Outcome              *Outcome      `json:"outcome"`
	EndReason            *EndReason    `json:"endReason"`
	MyScore              int32         `json:"myScore"`
	OpponentScore        int32         `json:"opponentScore"`
	Round                *RoundView    `json:"round"`
	CompletedRounds      []RoundResult `json:"completedRounds"`
	ServerTime           time.Time     `json:"serverTime"`
}

type Player struct {
	Username string `json:"username"`
}

type RoundView struct {
	ID               string      `json:"id"`
	Number           int32       `json:"number"`
	Status           RoundStatus `json:"status"`
	MyStage          Stage       `json:"myStage"`
	MyPoints         int32       `json:"myPoints"`
	MyFinished       bool        `json:"myFinished"`
	OpponentFinished bool        `json:"opponentFinished"`
	MyGuesses        int32       `json:"myGuesses"`
	StageEndsAt      *time.Time  `json:"stageEndsAt"`
}

type RoundResult struct {
	Number         int32 `json:"number"`
	MyPoints       int32 `json:"myPoints"`
	OpponentPoints int32 `json:"opponentPoints"`
	MySong         Song  `json:"mySong"`
	OpponentSong   Song  `json:"opponentSong"`
}

type Song struct {
	Title  string `json:"title"`
	Artist string `json:"artist"`
}

func (s *Service) Get(ctx context.Context, userID, id pgtype.UUID) (View, error) {
	return loadView(ctx, dbgen.New(s.pool), userID, id)
}

func loadView(ctx context.Context, q *dbgen.Queries, userID, id pgtype.UUID) (View, error) {
	rows, err := q.GetBattleView(ctx, dbgen.GetBattleViewParams{ID: id, UserID: userID})
	if err != nil {
		return View{}, fmt.Errorf("read battle: %w", err)
	}
	if len(rows) == 0 {
		return View{}, ErrNotFound
	}
	rounds := make([]dbgen.ListBattleRoundsRow, 0, MaxRounds)
	for _, r := range rows {
		if r.RoundID.Valid {
			rounds = append(rounds, viewRound(r))
		}
	}
	head := rows[0]
	view := playerView(head.Battle, battlePlayers{host: head.HostUsername, guest: pgtype.Text{String: head.GuestUsername, Valid: head.Battle.GuestID.Valid}}, rounds, userID)
	view.ServerTime = head.ServerTime.Time
	return view, nil
}

func viewRound(r dbgen.GetBattleViewRow) dbgen.ListBattleRoundsRow {
	return dbgen.ListBattleRoundsRow{ID: r.RoundID, RoundNumber: r.RoundNumber.Int32, Status: r.RoundStatus.String,
		HostStage: r.HostStage.String, GuestStage: r.GuestStage.String, HostPoints: r.HostPoints.Int32, GuestPoints: r.GuestPoints.Int32,
		HostFinished: r.HostFinished.Bool, GuestFinished: r.GuestFinished.Bool,
		HostStageStartedAt: r.HostStageStartedAt, GuestStageStartedAt: r.GuestStageStartedAt, MyGuesses: r.MyGuesses,
		HostTitle: r.HostTitle, HostArtist: r.HostArtist, GuestTitle: r.GuestTitle, GuestArtist: r.GuestArtist}
}

type battlePlayers struct {
	host  string
	guest pgtype.Text
}

func playerView(b dbgen.Battle, players battlePlayers, rounds []dbgen.ListBattleRoundsRow, userID pgtype.UUID) View {
	isHost := b.HostID == userID
	v := View{ID: b.ID.String(), Status: Status(b.Status), InviteCode: b.InviteCode, CurrentRound: b.CurrentRound, Rounds: b.RoundCount,
		OpponentJoined: b.GuestID.Valid,
		MyLineupLocked: len(rounds) == int(b.RoundCount), OpponentLineupLocked: len(rounds) == int(b.RoundCount),
		CompletedRounds: make([]RoundResult, 0, len(rounds))}
	if b.GuessSeconds.Valid {
		v.GuessSeconds = &b.GuessSeconds.Int32
	}
	v.Me, v.Opponent = viewPlayers(players, isHost)
	for _, r := range rounds {
		v.addRound(b, r, isHost)
	}
	v.Outcome = outcome(b.Status, b.WinnerID, userID)
	if b.EndReason.Valid {
		v.EndReason = new(EndReason(b.EndReason.String))
	}
	return v
}

func viewPlayers(players battlePlayers, isHost bool) (me Player, opponent *Player) {
	host := Player{Username: players.host}
	if !isHost {
		return Player{Username: players.guest.String}, &host
	}
	if players.guest.Valid {
		return host, &Player{Username: players.guest.String}
	}
	return host, nil
}

func (v *View) addRound(b dbgen.Battle, r dbgen.ListBattleRoundsRow, isHost bool) {
	mine, theirs := playerRounds(r, isHost)
	v.MyLineupLocked = v.MyLineupLocked && mine.song.Title != ""
	v.OpponentLineupLocked = v.OpponentLineupLocked && theirs.song.Title != ""
	if r.Status == "FINISHED" || b.Status != "ONGOING" {
		v.MyScore += mine.points
		v.OpponentScore += theirs.points
	}
	if b.Status == "ONGOING" && r.RoundNumber == b.CurrentRound {
		v.Round = currentRoundView(b, r, mine, theirs)
	}
	if r.Status == "FINISHED" {
		v.CompletedRounds = append(v.CompletedRounds, RoundResult{Number: r.RoundNumber, MyPoints: mine.points, OpponentPoints: theirs.points, MySong: mine.song, OpponentSong: theirs.song})
	}
}

func currentRoundView(b dbgen.Battle, r dbgen.ListBattleRoundsRow, mine, theirs playerRound) *RoundView {
	round := &RoundView{ID: r.ID.String(), Number: r.RoundNumber, Status: RoundStatus(r.Status), MyStage: Stage(mine.stage), MyPoints: mine.points, MyFinished: mine.finished, OpponentFinished: theirs.finished, MyGuesses: r.MyGuesses}
	if deadline, ok := stageDeadline(b, mine.side); ok {
		round.StageEndsAt = &deadline
	}
	return round
}

type playerRound struct {
	side
	song   Song
	points int32
}

func playerRounds(r dbgen.ListBattleRoundsRow, isHost bool) (mine, theirs playerRound) {
	host := playerRound{side{r.HostStage, r.HostFinished, r.HostStageStartedAt}, Song{r.HostTitle, r.HostArtist}, r.HostPoints}
	guest := playerRound{side{r.GuestStage, r.GuestFinished, r.GuestStageStartedAt}, Song{r.GuestTitle, r.GuestArtist}, r.GuestPoints}
	return sides(isHost, host, guest)
}

func outcome(status string, winnerID, userID pgtype.UUID) *Outcome {
	if Status(status) != StatusFinished {
		return nil
	}
	result := OutcomeDraw
	if winnerID.Valid {
		result = OutcomeLoss
		if winnerID == userID {
			result = OutcomeWin
		}
	}
	return &result
}

const maxListedBattles = 20

type Summary struct {
	ID             string     `json:"id"`
	Status         Status     `json:"status"`
	Rounds         int32      `json:"rounds"`
	CurrentRound   int32      `json:"currentRound"`
	Opponent       *Player    `json:"opponent"`
	InviteCode     *string    `json:"inviteCode"`
	MyScore        int32      `json:"myScore"`
	OpponentScore  int32      `json:"opponentScore"`
	Outcome        *Outcome   `json:"outcome"`
	EndReason      *EndReason `json:"endReason"`
	LastActivityAt time.Time  `json:"lastActivityAt"`
}

func (s *Service) List(ctx context.Context, userID pgtype.UUID) ([]Summary, error) {
	rows, err := dbgen.New(s.pool).ListBattlesForUser(ctx, dbgen.ListBattlesForUserParams{UserID: userID, MaxBattles: maxListedBattles})
	if err != nil {
		return nil, fmt.Errorf("list battles: %w", err)
	}
	battles := make([]Summary, 0, len(rows))
	for _, r := range rows {
		summary := Summary{ID: r.ID.String(), Status: Status(r.Status), Rounds: r.RoundCount, CurrentRound: r.CurrentRound,
			MyScore: r.MyScore, OpponentScore: r.OpponentScore, Outcome: outcome(r.Status, r.WinnerID, userID),
			LastActivityAt: r.LastActivityAt.Time}
		if r.OpponentUsername.Valid {
			summary.Opponent = &Player{Username: r.OpponentUsername.String}
		}
		if r.Status == "PENDING" && r.HostID == userID {
			summary.InviteCode = new(r.InviteCode)
		}
		if r.EndReason.Valid {
			summary.EndReason = new(EndReason(r.EndReason.String))
		}
		battles = append(battles, summary)
	}
	return battles, nil
}
