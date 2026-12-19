CREATE TABLE pilots (
 id TEXT PRIMARY KEY, player TEXT UNIQUE NOT NULL, tag TEXT UNIQUE NOT NULL,
 name TEXT NOT NULL, country TEXT NOT NULL, hero INTEGER NOT NULL,
 seen INTEGER NOT NULL, available INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE friendships (
 a TEXT NOT NULL, b TEXT NOT NULL, sender TEXT NOT NULL, accepted INTEGER NOT NULL DEFAULT 0,
 star_a INTEGER NOT NULL DEFAULT 0, star_b INTEGER NOT NULL DEFAULT 0,
 host TEXT, room TEXT, until_ms INTEGER,
 PRIMARY KEY(a,b)
);
--> statement-breakpoint
CREATE INDEX friends_by_b ON friendships(b);
