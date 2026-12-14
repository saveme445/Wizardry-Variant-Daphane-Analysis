CREATE TABLE IF NOT EXISTS reports (
 id TEXT PRIMARY KEY NOT NULL,
 session_id TEXT NOT NULL,
 version TEXT NOT NULL,
 received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 payload TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_session_received ON reports(session_id,received_at);
