const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../db/street_arcade.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Run schema first
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schema);

console.log('🌱 Seeding database...');

// Create demo users
const users = [
  { username: 'SpeedDemon', email: 'speed@demo.com', password: 'demo123' },
  { username: 'PenMaster', email: 'pen@demo.com', password: 'demo123' },
  { username: 'BalanceKing', email: 'balance@demo.com', password: 'demo123' },
  { username: 'ArcadeQueen', email: 'queen@demo.com', password: 'demo123' },
  { username: 'StreetRacer', email: 'racer@demo.com', password: 'demo123' },
];

const avatars = ['🎮', '🕹️', '🏍️', '✏️', '⚖️', '🎯', '🔥', '⭐', '🚀', '💎'];
const games = ['dog-chase', 'pen-battle', 'balancing'];
const userIds = [];

const insertUser = db.prepare(
  'INSERT OR IGNORE INTO users (id, username, email, password_hash, avatar_url, total_score, games_played) VALUES (?, ?, ?, ?, ?, ?, ?)'
);

const insertScore = db.prepare(
  'INSERT INTO scores (id, user_id, game_id, score, level, completion_time) VALUES (?, ?, ?, ?, ?, ?)'
);

const insertSettings = db.prepare(
  'INSERT OR IGNORE INTO settings (user_id) VALUES (?)'
);

const insertAchievement = db.prepare(
  'INSERT OR IGNORE INTO achievements (user_id, achievement_key) VALUES (?, ?)'
);

const insertProgress = db.prepare(`
  INSERT OR IGNORE INTO progress (user_id, game_id, level_data, current_level)
  VALUES (?, ?, ?, ?)
`);

const seedTransaction = db.transaction(() => {
  for (const u of users) {
    const id = uuidv4();
    const hash = bcrypt.hashSync(u.password, 12);
    const avatar = avatars[Math.floor(Math.random() * avatars.length)];
    const totalScore = Math.floor(Math.random() * 5000) + 500;
    const gamesPlayed = Math.floor(Math.random() * 50) + 5;

    insertUser.run(id, u.username, u.email, hash, avatar, totalScore, gamesPlayed);
    insertSettings.run(id);
    userIds.push(id);

    // Insert scores
    for (const game of games) {
      const numScores = Math.floor(Math.random() * 10) + 3;
      for (let i = 0; i < numScores; i++) {
        insertScore.run(
          uuidv4(), id, game,
          Math.floor(Math.random() * 1000) + 50,
          Math.floor(Math.random() * 5) + 1,
          Math.random() * 120 + 10
        );
      }
    }

    // Insert some achievements
    const achievementKeys = ['first_game', 'score_100', 'games_10'];
    for (const key of achievementKeys) {
      if (Math.random() > 0.3) {
        insertAchievement.run(id, key);
      }
    }

    // Insert progress
    for (const game of games) {
      insertProgress.run(
        id, game,
        JSON.stringify({ lives: 3, powerups: [] }),
        Math.floor(Math.random() * 5) + 1
      );
    }
  }
});

seedTransaction();

console.log(`✅ Seeded ${users.length} users with scores, achievements, and progress`);
console.log('Demo login: email=speed@demo.com password=demo123');

db.close();
