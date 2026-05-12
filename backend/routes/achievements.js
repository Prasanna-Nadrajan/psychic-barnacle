const express = require('express');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/achievements - Get user's achievements
router.get('/', authenticate, (req, res) => {
  const db = req.app.locals.db;

  const definitions = db.prepare('SELECT * FROM achievement_definitions').all();
  const unlocked = db.prepare('SELECT achievement_key, unlocked_at FROM achievements WHERE user_id = ?').all(req.userId);

  const unlockedMap = {};
  unlocked.forEach(a => { unlockedMap[a.achievement_key] = a.unlocked_at; });

  const result = definitions.map(def => ({
    key: def.key,
    title: def.title,
    description: def.description,
    icon: def.icon,
    game_id: def.game_id,
    unlocked: !!unlockedMap[def.key],
    unlocked_at: unlockedMap[def.key] || null
  }));

  res.json(result);
});

// POST /api/achievements - Unlock an achievement
router.post('/', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { achievement_key } = req.body;

  if (!achievement_key) {
    return res.status(400).json({ error: 'achievement_key is required' });
  }

  // Check definition exists
  const def = db.prepare('SELECT * FROM achievement_definitions WHERE key = ?').get(achievement_key);
  if (!def) {
    return res.status(404).json({ error: 'Achievement not found' });
  }

  // Check if already unlocked
  const existing = db.prepare(
    'SELECT * FROM achievements WHERE user_id = ? AND achievement_key = ?'
  ).get(req.userId, achievement_key);

  if (existing) {
    return res.json({ already_unlocked: true, ...def });
  }

  db.prepare(
    'INSERT INTO achievements (user_id, achievement_key) VALUES (?, ?)'
  ).run(req.userId, achievement_key);

  res.status(201).json({
    unlocked: true,
    ...def
  });
});

module.exports = router;
