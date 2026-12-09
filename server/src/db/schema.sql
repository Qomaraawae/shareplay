PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sessions (
    id            TEXT PRIMARY KEY,
    host_token    TEXT NOT NULL,
    current_track TEXT,
    position_ms   INTEGER DEFAULT 0,
    is_playing    INTEGER DEFAULT 0,
    server_ts     INTEGER,
    created_at    INTEGER NOT NULL,
    ended_at      INTEGER
);

CREATE TABLE IF NOT EXISTS queue_items (
    id         TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    track      TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    added_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_queue_session
    ON queue_items(session_id, sort_order);

CREATE TABLE IF NOT EXISTS track_cache (
    cache_key   TEXT PRIMARY KEY,
    preview_url TEXT,
    apple_url   TEXT,
    spotify_uri TEXT,
    duration_ms INTEGER,
    resolved_at INTEGER NOT NULL
);