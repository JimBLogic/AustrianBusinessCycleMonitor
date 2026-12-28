CREATE TABLE macro_refresh_control (
 id TEXT PRIMARY KEY NOT NULL, owner TEXT, expires_at TEXT NOT NULL, next_allowed_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE macro_refresh_attempts (
 id TEXT PRIMARY KEY NOT NULL, started_at TEXT NOT NULL, finished_at TEXT,
 outcome TEXT NOT NULL, mode TEXT NOT NULL, snapshot_at TEXT, provider_checked_at TEXT, error_code TEXT
);
--> statement-breakpoint
CREATE INDEX macro_refresh_attempts_started_at_idx ON macro_refresh_attempts(started_at);
--> statement-breakpoint
