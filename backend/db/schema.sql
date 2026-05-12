-- Street Arcade Database Schema (SQLite)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  total_score INTEGER DEFAULT 0,
  games_played INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS scores (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  level INTEGER DEFAULT 1,
  completion_time REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_scores_user ON scores(user_id);
CREATE INDEX IF NOT EXISTS idx_scores_game ON scores(game_id);
CREATE INDEX IF NOT EXISTS idx_scores_ranking ON scores(game_id, score DESC);

CREATE TABLE IF NOT EXISTS progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  game_id TEXT NOT NULL,
  level_data TEXT DEFAULT '{}',
  current_level INTEGER DEFAULT 1,
  last_played TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, game_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  achievement_key TEXT NOT NULL,
  unlocked_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, achievement_key)
);

CREATE TABLE IF NOT EXISTS achievement_definitions (
  key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT DEFAULT '🏆',
  game_id TEXT,
  requirement TEXT DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS settings (
  user_id TEXT PRIMARY KEY,
  sound INTEGER DEFAULT 1,
  music INTEGER DEFAULT 1,
  difficulty TEXT DEFAULT 'medium',
  language TEXT DEFAULT 'en',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Insert default achievement definitions
INSERT OR IGNORE INTO achievement_definitions (key, title, description, icon, game_id) VALUES
  ('first_game', 'First Steps', 'Play your first game', '🎮', NULL),
  ('score_100', 'Century', 'Score 100 points in any game', '💯', NULL),
  ('score_500', 'High Roller', 'Score 500 points in any game', '🔥', NULL),
  ('score_1000', 'Legend', 'Score 1000 points in any game', '⭐', NULL),
  ('games_10', 'Dedicated', 'Play 10 games', '🎯', NULL),
  ('games_50', 'Arcade Addict', 'Play 50 games', '🕹️', NULL),
  ('dog_chase_escape', 'Road Runner', 'Complete Dog Chase Level 1', '🏍️', 'dog-chase'),
  ('dog_chase_master', 'Speed Demon', 'Complete all Dog Chase levels', '🏆', 'dog-chase'),
  ('dog_chase_no_hit', 'Untouchable', 'Complete a Dog Chase level without being hit', '🛡️', 'dog-chase'),
  ('pen_battle_win', 'First Strike', 'Win your first Pen Battle', '✏️', 'pen-battle'),
  ('pen_battle_streak', 'Winning Streak', 'Win 5 Pen Battles in a row', '🔥', 'pen-battle'),
  ('pen_battle_perfect', 'Flawless Victory', 'Win without opponent touching your pen', '💎', 'pen-battle'),
  ('balance_30s', 'Steady Hands', 'Balance for 30 seconds', '⚖️', 'balancing'),
  ('balance_60s', 'Rock Solid', 'Balance for 60 seconds', '🪨', 'balancing'),
  ('balance_master', 'Zen Master', 'Complete all Balancing levels', '🧘', 'balancing');
