# Database

Migrations live in `db/migrations` and are applied with goose, as shown in the
[development guide](../operations/00_development.md). These notes cover migrations that need
care on a database that already has data.

## 00003_battle_round_limit

Migration `00003_battle_round_limit.sql` enforces the seven-round limit for
existing databases. It fails without converting or deleting data if an existing
battle exceeds seven rounds. Inspect such battles before migrating:

```sql
SELECT id, status, round_count FROM battles WHERE round_count > 7;
```

Resolve those records deliberately before rerunning migrations. The migration's
rollback removes the new constraint and restores the previous maximum of ten.

## 00004_round_scoring

Migration `00004_round_scoring.sql` adds streak bonuses; apply it before running
an API that awards them. It preserves existing points, raises the per-round
ceiling to 120, and permits base-plus-bonus points on guesses. Existing battle
views can still read these points. Rollback restores the old checks only when
all stored points satisfy them. It refuses incompatible points atomically
without changing or deleting data; inspect and decide how to handle affected
battles before retrying rollback:

```sql
SELECT id, host_points, guest_points FROM rounds
WHERE host_points > 100 OR guest_points > 100;
SELECT id, points_awarded FROM guesses
WHERE points_awarded NOT IN (0, 20, 50, 75, 100);
```

Do not roll back while an API that awards streak bonuses is still accepting
guesses.

## 00005_battle_endings

Migration `00005_battle_endings.sql` records activity times and end reasons and
marks existing finished battles `COMPLETED`. Battles still running when it is
applied count as active at that moment, so none can time out until five or
fifteen minutes after the migration. Its rollback refuses, without
changing data, while any battle is `CANCELLED`; it drops recorded end reasons.

## 00006_list_indexes

Migration `00006_list_indexes.sql` adds indexes for the battle list and the
catalog. Its rollback drops them.

## 00007_guess_timer_and_events

Migration `00007_guess_timer_and_events.sql` adds the optional per-battle guess
timer, per-player stem start times, a `timed_out` flag on guesses, and triggers
that send a `battle_events` notification when a battle or round changes.
Existing battles have no timer, and rounds in progress get no deadline. Rollback
drops the triggers and columns, including the timer settings and timeout flags;
timed-out guesses remain wrong guesses with an empty guess.

## 00008_deleted_song_titles

Migration `00008_deleted_song_titles.sql` adds columns that keep the title and
artist of a deleted song on the rounds that used it, and lets a round refer to
a deleted song through them. Rollback refuses, without changing data, while a
started or finished round refers to a deleted song; rounds still waiting for
lineups lose the kept titles. Inspect those rounds before rolling back:

```sql
SELECT id, battle_id, status FROM rounds
WHERE deleted_host_title IS NOT NULL OR deleted_guest_title IS NOT NULL;
```

## 00009_guess_number

Migration `00009_guess_number.sql` renames `guesses.attempt` to
`guesses.number`, with its constraints, so "attempt" means only a processing
attempt. The renamed API fields make old and new builds incompatible in both directions:
the Helm migration job runs before the new API pods start, so old API pods fail
every guess until the rollout finishes, and a web client loaded before the
deploy gets `400` on guesses until the page is reloaded. Deploy it when no
battle is running. Rollback renames everything back and needs the previous
API and web client.
