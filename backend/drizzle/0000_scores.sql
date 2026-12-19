CREATE TABLE scores (
 player TEXT PRIMARY KEY,
 alias TEXT NOT NULL,
 points INTEGER NOT NULL CHECK(points BETWEEN 1 AND 100000),
 achieved INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX leaderboard ON scores(points DESC, achieved, player);
