CREATE TABLE rooms (code TEXT PRIMARY KEY, version INTEGER NOT NULL, stamp INTEGER NOT NULL, body TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX room_activity ON rooms (stamp);
