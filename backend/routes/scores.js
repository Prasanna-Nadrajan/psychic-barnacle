const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/scores - Submit a score
router.post('/', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { game_id, score, level, completion_time } = req.body;

  if (!game_id || score === undefined) {
    return res.status(400).json({ error: 'game_id and score are required' });
  }

  const validGames = ['dog-chase', 'pen-battle', 'balancing'];
  if (!validGames.includes(game_id)) {
    return res.status(400).json({ error: 'Invalid game_id' });
  }

  const id = uuidv4();
  db.prepare(
    'INSERT INTO scores (id, user_id, game_id, score, level, completion_time) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.userId, game_id, score, level || 1, completion_time || 0);

  // Update user totals
  db.prepare(
    'UPDATE users SET total_score = total_score + ?, games_played = games_played + 1 WHERE id = ?'
  ).run(score, req.userId);

  res.status(201).json({
    id,
    user_id: req.userId,
    game_id,
    score,
    level: level || 1,
    completion_time: completion_time || 0
  });
});

// GET /api/scores/:gameId - Get user's score history
router.get('/:gameId', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { gameId } = req.params;
  const limit = parseInt(req.query.limit) || 20;

  const scores = db.prepare(
    'SELECT id, score, level, completion_time, created_at FROM scores WHERE user_id = ? AND game_id = ? ORDER BY created_at DESC LIMIT ?'
  ).all(req.userId, gameId, limit);

  const best = db.prepare(
    'SELECT MAX(score) as best_score, COUNT(*) as total_games FROM scores WHERE user_id = ? AND game_id = ?'
  ).get(req.userId, gameId);

  res.json({
    scores,
    best_score: best.best_score || 0,
    total_games: best.total_games || 0
  });
});

module.exports = router;
