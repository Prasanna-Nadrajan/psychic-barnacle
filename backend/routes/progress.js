const express = require('express');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/progress - Save game progress
router.post('/', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { game_id, level_data, current_level } = req.body;

  if (!game_id) {
    return res.status(400).json({ error: 'game_id is required' });
  }

  db.prepare(`
    INSERT INTO progress (user_id, game_id, level_data, current_level, last_played)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, game_id) DO UPDATE SET
      level_data = excluded.level_data,
      current_level = excluded.current_level,
      last_played = datetime('now')
  `).run(req.userId, game_id, JSON.stringify(level_data || {}), current_level || 1);

  res.json({ success: true });
});

// GET /api/progress/:gameId - Load saved progress
router.get('/:gameId', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { gameId } = req.params;

  const progress = db.prepare(
    'SELECT game_id, level_data, current_level, last_played FROM progress WHERE user_id = ? AND game_id = ?'
  ).get(req.userId, gameId);

  if (!progress) {
    return res.json({ game_id: gameId, level_data: {}, current_level: 1, last_played: null });
  }

  res.json({
    ...progress,
    level_data: JSON.parse(progress.level_data || '{}')
  });
});

// GET /api/progress - Get all progress for user
router.get('/', authenticate, (req, res) => {
  const db = req.app.locals.db;

  const allProgress = db.prepare(
    'SELECT game_id, level_data, current_level, last_played FROM progress WHERE user_id = ?'
  ).all(req.userId);

  const result = {};
  allProgress.forEach(p => {
    result[p.game_id] = {
      ...p,
      level_data: JSON.parse(p.level_data || '{}')
    };
  });

  res.json(result);
});

module.exports = router;
