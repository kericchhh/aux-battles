-- +goose Up
ALTER TABLE guesses RENAME COLUMN attempt TO number;
ALTER TABLE guesses RENAME CONSTRAINT guesses_attempt_not_null TO guesses_number_not_null;
ALTER TABLE guesses RENAME CONSTRAINT guesses_attempt_check TO guesses_number_check;
ALTER TABLE guesses RENAME CONSTRAINT guesses_round_id_user_id_attempt_key TO guesses_round_id_user_id_number_key;

-- +goose Down
ALTER TABLE guesses RENAME CONSTRAINT guesses_round_id_user_id_number_key TO guesses_round_id_user_id_attempt_key;
ALTER TABLE guesses RENAME CONSTRAINT guesses_number_check TO guesses_attempt_check;
ALTER TABLE guesses RENAME CONSTRAINT guesses_number_not_null TO guesses_attempt_not_null;
ALTER TABLE guesses RENAME COLUMN number TO attempt;
