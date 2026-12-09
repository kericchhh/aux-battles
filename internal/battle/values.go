package battle

type Status string

const (
	StatusPending   Status = "PENDING"
	StatusSelecting Status = "SELECTING"
	StatusOngoing   Status = "ONGOING"
	StatusFinished  Status = "FINISHED"
	StatusCancelled Status = "CANCELLED"
)

type Stage string

const (
	StageDrum   Stage = "DRUM"
	StageBass   Stage = "BASS"
	StageMelody Stage = "MELODY"
	StageFull   Stage = "FULL"
)

type Outcome string

const (
	OutcomeWin  Outcome = "WIN"
	OutcomeLoss Outcome = "LOSS"
	OutcomeDraw Outcome = "DRAW"
)

type EndReason string

const (
	EndReasonCompleted EndReason = "COMPLETED"
	EndReasonForfeit   EndReason = "FORFEIT"
	EndReasonTimeout   EndReason = "TIMEOUT"
)

type RoundStatus string

const (
	RoundWaiting  RoundStatus = "WAITING"
	RoundGuessing RoundStatus = "GUESSING"
	RoundFinished RoundStatus = "FINISHED"
)

type LineupStatus string

const (
	LineupWaiting LineupStatus = "WAITING_ON_OPPONENT"
	LineupStarted LineupStatus = "BATTLE_STARTED"
)

type Verdict string

const (
	VerdictCorrect   Verdict = "CORRECT"
	VerdictIncorrect Verdict = "INCORRECT"
	VerdictTimedOut  Verdict = "TIMED_OUT"
)
