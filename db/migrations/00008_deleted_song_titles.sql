-- +goose Up
ALTER TABLE rounds
    ADD COLUMN deleted_host_title text,
    ADD COLUMN deleted_host_artist text,
    ADD COLUMN deleted_guest_title text,
    ADD COLUMN deleted_guest_artist text;
ALTER TABLE rounds DROP CONSTRAINT rounds_check;
ALTER TABLE rounds ADD CONSTRAINT rounds_check CHECK (
    status = 'WAITING' OR (
        (host_song_id IS NOT NULL OR deleted_host_title IS NOT NULL)
        AND (guest_song_id IS NOT NULL OR deleted_guest_title IS NOT NULL)
    )
);

-- +goose Down
ALTER TABLE rounds DROP CONSTRAINT rounds_check;
ALTER TABLE rounds ADD CONSTRAINT rounds_check CHECK (
    status = 'WAITING' OR (host_song_id IS NOT NULL AND guest_song_id IS NOT NULL)
);
ALTER TABLE rounds
    DROP COLUMN deleted_guest_artist,
    DROP COLUMN deleted_guest_title,
    DROP COLUMN deleted_host_artist,
    DROP COLUMN deleted_host_title;
