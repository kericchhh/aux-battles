package battle

import (
	"context"
	"os"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/kericchhh/aux-battles/internal/media"
)

func TestListShowsOnlyOwnBattlesActiveFirst(t *testing.T) {
	s, ctx, u := serviceFixture(t)
	finished, err := s.Create(ctx, u[0], 1, 0)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Forfeit(ctx, u[0], finished); err != nil {
		t.Fatal(err)
	}
	joined, err := s.Create(ctx, u[1], 2, 0)
	if err != nil {
		t.Fatal(err)
	}
	var code string
	if err := s.pool.QueryRow(ctx, `SELECT invite_code FROM battles WHERE id=$1`, joined).Scan(&code); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Join(ctx, u[0], code); err != nil {
		t.Fatal(err)
	}
	pending, err := s.Create(ctx, u[0], 3, 0)
	if err != nil {
		t.Fatal(err)
	}
	stranger, err := s.Create(ctx, u[2], 1, 0)
	if err != nil {
		t.Fatal(err)
	}
	ongoing, err := s.Create(ctx, u[0], 1, 0)
	if err != nil {
		t.Fatal(err)
	}
	execSQL(t, s, ctx, `UPDATE battles SET last_activity_at = now() + CASE id
		WHEN $1 THEN interval '-1 hour' WHEN $2 THEN interval '-2 hours' ELSE interval '1 hour' END,
		guest_id = CASE WHEN id = $2 THEN $4::uuid END, status = CASE WHEN id = $2 THEN 'ONGOING' ELSE status END
		WHERE id IN ($1, $2, $3)`, pending, ongoing, finished, u[2])

	list, err := s.List(ctx, u[0])
	if err != nil {
		t.Fatal(err)
	}
	ids := make([]string, len(list))
	for i, summary := range list {
		ids[i] = summary.ID
		if summary.ID == stranger.String() {
			t.Fatal("listed another player's battle")
		}
	}
	if len(list) != 4 || ids[0] != joined.String() || ids[1] != pending.String() || ids[2] != ongoing.String() || ids[3] != finished.String() {
		t.Fatalf("order = %v, want joined, pending, ongoing, finished", ids)
	}
	if list[0].Opponent == nil || list[0].InviteCode != nil || list[0].Status != "SELECTING" || list[0].Rounds != 2 {
		t.Fatalf("joined summary = %+v", list[0])
	}
	if list[1].Opponent != nil || list[1].InviteCode == nil || len(*list[1].InviteCode) != 6 {
		t.Fatalf("pending host summary = %+v", list[1])
	}
	if list[3].Status != "CANCELLED" || list[3].EndReason == nil || *list[3].EndReason != "FORFEIT" || list[3].Outcome != nil {
		t.Fatalf("cancelled summary = %+v", list[3])
	}

	guestList, err := s.List(ctx, u[1])
	if err != nil {
		t.Fatal(err)
	}
	if len(guestList) != 1 || guestList[0].Opponent == nil || guestList[0].InviteCode != nil {
		t.Fatalf("host-of-joined list = %+v", guestList)
	}
}

func TestListIsCapped(t *testing.T) {
	s, ctx, u := serviceFixture(t)
	ids := make([]pgtype.UUID, maxListedBattles+2)
	for i := range ids {
		var err error
		if ids[i], err = s.Create(ctx, u[2], 1, 0); err != nil {
			t.Fatal(err)
		}
	}
	execSQL(t, s, ctx, `UPDATE battles SET last_activity_at = '2026-01-02'::timestamptz
		- CASE WHEN id = ANY($2) THEN interval '1 hour' ELSE interval '0' END WHERE host_id = $1`, u[2], ids[:2])
	list, err := s.List(ctx, u[2])
	if err != nil {
		t.Fatal(err)
	}
	if len(list) != maxListedBattles {
		t.Fatalf("listed %d battles, want %d", len(list), maxListedBattles)
	}
	if list[0].InviteCode == nil || list[1].InviteCode == nil || *list[0].InviteCode == *list[1].InviteCode {
		t.Fatal("expected distinct invite codes for the first two lobbies")
	}
	for i, summary := range list {
		if summary.ID == ids[0].String() || summary.ID == ids[1].String() || i > 0 && summary.ID <= list[i-1].ID {
			t.Fatalf("listed %v at %d; want the latest battles, ties ordered by id", summary.ID, i)
		}
	}
}

func TestViewRevealsSongsOnlyAfterBothPlayersFinish(t *testing.T) {
	s, users, id, _ := activeBattle(t, 2)
	ctx := t.Context()
	view := viewFor(t, s, ctx, users[0], id)
	if view.Me.Username == "" || view.Opponent == nil || view.Opponent.Username == view.Me.Username {
		t.Fatalf("players me=%+v opponent=%+v", view.Me, view.Opponent)
	}
	var roundID pgtype.UUID
	if err := roundID.Scan(view.Round.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); err != nil {
		t.Fatal(err)
	}
	for _, user := range users[:2] {
		view := viewFor(t, s, ctx, user, id)
		if len(view.CompletedRounds) != 0 || view.MyScore != 0 || view.OpponentScore != 0 {
			t.Fatalf("revealed before the round finished: %+v", view)
		}
		list, err := s.List(ctx, user)
		if err != nil {
			t.Fatal(err)
		}
		if len(list) != 1 || list[0].MyScore != 0 || list[0].OpponentScore != 0 {
			t.Fatalf("listed scores before the round finished: %+v", list)
		}
	}
	if _, err := s.SubmitGuess(ctx, users[1], roundID, "Host selection", 1); err != nil {
		t.Fatal(err)
	}
	host := viewFor(t, s, ctx, users[0], id)
	guest, err := s.Get(ctx, users[1], id)
	if err != nil {
		t.Fatal(err)
	}
	if len(host.CompletedRounds) != 1 || host.CompletedRounds[0].MySong.Title != "Host selection" || host.CompletedRounds[0].OpponentSong.Title != "Guest selection" || host.CompletedRounds[0].MyPoints != 100 {
		t.Fatalf("host completed = %+v", host.CompletedRounds)
	}
	if len(guest.CompletedRounds) != 1 || guest.CompletedRounds[0].MySong.Title != "Guest selection" || guest.CompletedRounds[0].OpponentPoints != 100 {
		t.Fatalf("guest completed = %+v", guest.CompletedRounds)
	}
	list, err := s.List(ctx, users[0])
	if err != nil {
		t.Fatal(err)
	}
	if len(list) != 1 || list[0].MyScore != 100 || list[0].OpponentScore != 100 || list[0].CurrentRound != 2 || list[0].Opponent == nil {
		t.Fatalf("list after round one = %+v", list)
	}
}

func TestListSumsScoresAcrossRounds(t *testing.T) {
	s, users, id, _ := activeBattle(t, 2)
	ctx := t.Context()
	for round := range 2 {
		roundID := roundIDFor(t, s, ctx, users[0], id)
		if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); err != nil {
			t.Fatal(err)
		}
		number := int32(1)
		if round == 0 {
			if _, err := s.SubmitGuess(ctx, users[1], roundID, "wrong answer", number); err != nil {
				t.Fatal(err)
			}
			number++
		}
		if _, err := s.SubmitGuess(ctx, users[1], roundID, "Host selection", number); err != nil {
			t.Fatal(err)
		}
	}
	for i, user := range users[:2] {
		view := viewFor(t, s, ctx, user, id)
		list, err := s.List(ctx, user)
		if err != nil {
			t.Fatal(err)
		}
		if view.Status != "FINISHED" || len(view.CompletedRounds) != 2 || view.MyScore == view.OpponentScore {
			t.Fatalf("player %d view = %+v", i, view)
		}
		var mine, theirs int32
		for n, r := range view.CompletedRounds {
			if r.Number != int32(n+1) {
				t.Fatalf("player %d completed rounds out of order: %+v", i, view.CompletedRounds)
			}
			mine += r.MyPoints
			theirs += r.OpponentPoints
		}
		if len(list) != 1 || list[0].MyScore != mine || list[0].OpponentScore != theirs || list[0].MyScore != view.MyScore {
			t.Fatalf("player %d list = %+v, want %d-%d", i, list, mine, theirs)
		}
	}
}

func TestScoresIncludeInterruptedRoundAfterForfeit(t *testing.T) {
	s, users, id, _ := activeBattle(t, 2)
	ctx := t.Context()
	if _, err := s.SubmitGuess(ctx, users[0], roundIDFor(t, s, ctx, users[0], id), "Guest selection", 1); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Forfeit(ctx, users[1], id); err != nil {
		t.Fatal(err)
	}
	for i, user := range users[:2] {
		view := viewFor(t, s, ctx, user, id)
		list, err := s.List(ctx, user)
		if err != nil {
			t.Fatal(err)
		}
		mine, theirs, result := int32(100), int32(0), OutcomeWin
		if i == 1 {
			mine, theirs, result = theirs, mine, OutcomeLoss
		}
		if view.Status != "FINISHED" || view.MyScore != mine || view.OpponentScore != theirs || len(view.CompletedRounds) != 0 ||
			view.Outcome == nil || *view.Outcome != result || view.EndReason == nil || *view.EndReason != "FORFEIT" {
			t.Fatalf("player %d view = %+v", i, view)
		}
		if len(list) != 1 || list[0].MyScore != mine || list[0].OpponentScore != theirs ||
			list[0].Outcome == nil || *list[0].Outcome != result || list[0].EndReason == nil || *list[0].EndReason != "FORFEIT" {
			t.Fatalf("player %d list = %+v", i, list)
		}
	}
}

type writeAfterFirstRead struct {
	sql   string
	write func()
}

func (w *writeAfterFirstRead) TraceQueryStart(ctx context.Context, _ *pgx.Conn, data pgx.TraceQueryStartData) context.Context {
	w.sql = data.SQL
	return ctx
}

func (w *writeAfterFirstRead) TraceQueryEnd(context.Context, *pgx.Conn, pgx.TraceQueryEndData) {
	if !strings.HasPrefix(strings.ToLower(strings.TrimSpace(w.sql)), "begin") {
		w.runWrite()
	}
}

func (w *writeAfterFirstRead) TraceBatchStart(ctx context.Context, _ *pgx.Conn, _ pgx.TraceBatchStartData) context.Context {
	return ctx
}

func (w *writeAfterFirstRead) TraceBatchQuery(context.Context, *pgx.Conn, pgx.TraceBatchQueryData) {
	w.runWrite()
}

func (w *writeAfterFirstRead) TraceBatchEnd(context.Context, *pgx.Conn, pgx.TraceBatchEndData) {}

func (w *writeAfterFirstRead) runWrite() {
	if write := w.write; write != nil {
		w.write = nil
		write()
	}
}

func TestReadsIgnoreWritesCommittedAfterTheirFirstQuery(t *testing.T) {
	s, users, id, _ := activeBattle(t, 2)
	ctx := t.Context()
	config, err := pgxpool.ParseConfig(os.Getenv("TEST_DATABASE_URL"))
	if err != nil {
		t.Fatal(err)
	}
	tracer := &writeAfterFirstRead{}
	config.ConnConfig.Tracer = tracer
	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	reader := New(pool, media.New(""))
	reads := []func(*Service) (any, error){
		func(s *Service) (any, error) {
			view, err := s.Get(ctx, users[0], id)
			view.ServerTime = time.Time{}
			return view, err
		},
		func(s *Service) (any, error) { return s.List(ctx, users[0]) },
	}
	for round, read := range reads {
		roundID := roundIDFor(t, s, ctx, users[0], id)
		if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); err != nil {
			t.Fatal(err)
		}
		var writeErr error
		tracer.write = func() { _, writeErr = s.SubmitGuess(ctx, users[1], roundID, "Host selection", 1) }
		before, err := read(s)
		if err != nil {
			t.Fatal(err)
		}
		during, err := read(reader)
		if err != nil {
			t.Fatal(err)
		}
		if tracer.write != nil || writeErr != nil {
			t.Fatalf("round %d: concurrent write ran=%t err=%v", round+1, tracer.write == nil, writeErr)
		}
		if !reflect.DeepEqual(before, during) {
			t.Fatalf("round %d read mixed a later write:\nbefore %+v\nduring %+v", round+1, before, during)
		}
	}
	if view, err := s.Get(ctx, users[0], id); err != nil || view.Status != StatusFinished {
		t.Fatalf("writes did not land: %+v %v", view, err)
	}
}
