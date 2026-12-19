CREATE TABLE partidas (
 id INTEGER PRIMARY KEY,
 player TEXT NOT NULL, run_id TEXT NOT NULL,
 mode INTEGER NOT NULL, alias TEXT NOT NULL, avatar INTEGER NOT NULL,
 country TEXT NOT NULL, points INTEGER NOT NULL, published INTEGER NOT NULL,
 UNIQUE(player,run_id)
);
--> statement-breakpoint
CREATE INDEX partidas_mode ON partidas(mode,id DESC);
