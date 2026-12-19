CREATE TABLE battle_rooms (
 code TEXT PRIMARY KEY, rev INTEGER NOT NULL, expires INTEGER NOT NULL, data TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX room_expiry ON battle_rooms(expires);
--> statement-breakpoint
CREATE TABLE battle_results (
 id TEXT PRIMARY KEY, finished INTEGER NOT NULL,
 winner TEXT NOT NULL, loser TEXT NOT NULL, champion TEXT NOT NULL, opponent TEXT NOT NULL,
 tally INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX battle_wins ON battle_results(winner,finished);
--> statement-breakpoint
CREATE INDEX battle_losses ON battle_results(loser,finished);
