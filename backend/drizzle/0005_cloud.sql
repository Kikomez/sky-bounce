CREATE TABLE progress_backups (
 owner TEXT PRIMARY KEY,
 version INTEGER NOT NULL,
 updated INTEGER NOT NULL,
 payload TEXT NOT NULL
);
