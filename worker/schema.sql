CREATE TABLE IF NOT EXISTS capture_reports (
 session_id TEXT PRIMARY KEY NOT NULL,
 revision INTEGER NOT NULL CHECK(revision >= 1),
 id TEXT NOT NULL,
 version TEXT NOT NULL,
 received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 payload TEXT NOT NULL
);
