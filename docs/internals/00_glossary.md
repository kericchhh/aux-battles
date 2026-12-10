# Glossary

One word per thing, in code, API fields, docs, copy and prompts. Use the term
in the first column. The last column lists the words that term replaces.

## Game

| Term | Meaning | Replaces |
| --- | --- | --- |
| battle | One contest between two players, from creation to its end. Statuses `PENDING`, `SELECTING`, `ONGOING`, `FINISHED`, `CANCELLED`. | match, game |
| lobby | A battle in `PENDING`, waiting for its guest. Its screen is the waiting room. | — |
| home | The signed-in start page: start or join a battle, your stats, your battles. | lobby |
| player | The host or the guest of a battle. | participant |
| host, guest | The player who created the battle, and the player who joined it. | — |
| opponent | The other player, seen from one player's side. | — |
| invite code | The six letters and digits a guest joins with. | — |
| lineup | A player's ordered songs, one per round, locked once sent. | — |
| round | One song from each player; each guesses the other's. Statuses `WAITING`, `GUESSING`, `FINISHED`. | — |
| stage | Where a player stands in a round: `DRUM`, `BASS`, `MELODY`, `FULL`. It sets what they hear (a stem, or the clip at `FULL`) and what a correct guess is worth. | phase |
| guess | One title a player submits, numbered 1 to 4 within a round (`guesses.number`, `expectedGuess`, `myGuesses`). | attempt |
| points | What a player earns in one round: the stage's value plus any streak bonus. | score (for one round) |
| score | A player's total points in one battle. | — |
| streak bonus | 10 points per consecutive correct round before this one, up to 20. | — |
| guess timer | The optional 15- or 30-second limit per stage (`guessSeconds`). Running out records a `TIMED_OUT` guess. | — |
| end reason | Why a battle ended: `COMPLETED`, `FORFEIT` or `TIMEOUT`, the last after inactivity or a round where neither player guessed. | — |
| forfeit | A player gives up the battle: the opponent wins, or a lobby is cancelled. | quit |
| matching | Comparing a guess with the song title (`matchesTitle`, `MatchCard`). The only meaning of "match". | — |
| game | Aux Battles itself and its rules, as in "how to play". A single game is a battle. | — |

## Media

| Term | Meaning | Replaces |
| --- | --- | --- |
| song | An uploaded MP3 with a title, artist and genre. Statuses `PROCESSING`, `READY`, `FAILED`. | track |
| clip | The 12-second excerpt chosen at upload. The `FULL` stage plays it. | — |
| stem | One separated part of the clip: drums, bass, melody or vocals. Demucs writes the melody stem as `other.mp3`, and songs store that path. | track |
| song job | The queued processing of one upload (`song_jobs`). | — |
| processing attempt | One run of a song job; a job makes up to three. The only meaning of "attempt". | — |

## Workflow

Seams, work files, the four roles and the review lenses are defined in
[07_agent-workflow.md](07_agent-workflow.md); the gate in
[06_testing-and-checks.md](06_testing-and-checks.md).
