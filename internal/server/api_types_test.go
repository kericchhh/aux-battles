package server

import (
	"flag"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"

	"github.com/kericchhh/aux-battles/internal/battle"
	"github.com/kericchhh/aux-battles/internal/tsgen"
)

const apiTypesCommand = "go test ./internal/server -run TestAPITypesAreCurrent -update"

var updateAPITypes = flag.Bool("update", false, "rewrite web/src/api/types.gen.ts")

func apiTypes() (string, error) {
	g := tsgen.New(apiTypesCommand)
	g.Override(time.Time{}, "string")
	g.Override(pgtype.Text{}, "string | null")

	tsgen.Enum(g, "Role", roleUser, roleAdmin)
	tsgen.Enum(g, "BattleStatus", battle.StatusPending, battle.StatusSelecting, battle.StatusOngoing,
		battle.StatusFinished, battle.StatusCancelled)
	tsgen.Enum(g, "Stage", battle.StageDrum, battle.StageBass, battle.StageMelody, battle.StageFull)
	tsgen.Enum(g, "Outcome", battle.OutcomeWin, battle.OutcomeLoss, battle.OutcomeDraw)
	tsgen.Enum(g, "EndReason", battle.EndReasonCompleted, battle.EndReasonForfeit, battle.EndReasonTimeout)
	tsgen.Enum(g, "RoundStatus", battle.RoundWaiting, battle.RoundGuessing, battle.RoundFinished)
	tsgen.Enum(g, "Verdict", battle.VerdictCorrect, battle.VerdictIncorrect, battle.VerdictTimedOut)
	tsgen.Enum(g, "LineupStatus", battle.LineupWaiting, battle.LineupStarted)
	tsgen.Enum(g, "SongState", songProcessing, songReady, songFailed)

	g.Struct("SessionUser", registerResponse{})
	g.Struct("User", currentUserResponse{})
	g.Struct("Player", battle.Player{})
	g.Struct("SongInfo", battle.Song{})
	g.Struct("RoundView", battle.RoundView{})
	g.Struct("CompletedRound", battle.RoundResult{})
	g.Struct("Battle", battle.View{})
	g.Struct("BattleSummary", battle.Summary{})
	g.Struct("BattleRef", battleRef{})
	g.Struct("Stats", battle.Stats{})
	g.Struct("GuessResult", battle.GuessResult{})
	g.Struct("LineupResult", battle.LineupResult{})
	g.Struct("Song", songResponse{})
	g.Struct("SongPage", songPage{})
	g.Struct("SongStatus", songStatusResponse{})
	g.Struct("QueuedSong", queuedSong{})
	g.Struct("AdminSong", adminSong{})
	g.Struct("AdminSongPage", adminSongPage{})
	return g.Source()
}

func TestAPITypesAreCurrent(t *testing.T) {
	got, err := apiTypes()
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join("..", "..", "web", "src", "api", "types.gen.ts")
	if *updateAPITypes {
		if err := os.WriteFile(path, []byte(got), 0o644); err != nil {
			t.Fatal(err)
		}
		return
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if string(want) != got {
		t.Fatalf("%s is out of date; run: %s", path, apiTypesCommand)
	}
}
