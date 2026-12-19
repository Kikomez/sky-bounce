CREATE TABLE boards (
 mode INTEGER NOT NULL, period TEXT NOT NULL, player TEXT NOT NULL,
 alias TEXT NOT NULL, points INTEGER NOT NULL, achieved INTEGER NOT NULL,
 country TEXT NOT NULL, avatar INTEGER NOT NULL,
 PRIMARY KEY(mode,period,player)
);
--> statement-breakpoint
CREATE INDEX board_order ON boards(mode,period,points DESC,achieved,player);
