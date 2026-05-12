const express = require('express');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/leaderboard/:gameId - Top scores for a game
router.get('/:gameId', (req, res) => {
  const db = req.app.locals.db;
  const { gameId } = req.params;
  const limit = parseInt(req.query.limit) || 100;

  const leaderboard = db.prepare(`
    SELECT 
      s.user_id,
      u.username,
      u.avatar_url,
      MAX(s.score) as best_score,
      COUNT(s.id) as games_played,
      MIN(s.completion_time) as best_time,
      MAX(s.level) as highest_level
    FROM scores s
    JOIN users u ON s.user_id = u.id
    WHERE s.game_id = ?
    GROUP BY s.user_id
    ORDER BY best_score DESC
    LIMIT ?
  `).all(gameId, limit);

  // Add rank
  const ranked = leaderboard.map((entry, idx) => ({
    rank: idx + 1,
    ...entry
  }));

  res.json(ranked);
});

// GET /api/leaderboard/:gameId/rank - Current user's rank
router.get('/:gameId/rank', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { gameId } = req.params;

  const userBest = db.prepare(
    'SELECT MAX(score) as best_score FROM scores WHERE user_id = ? AND game_id = ?'
  ).get(req.userId, gameId);

  if (!userBest || !userBest.best_score) {
    return res.json({ rank: null, best_score: 0, message: 'No scores yet' });
  }

  const rank = db.prepare(`
    SELECT COUNT(DISTINCT user_id) + 1 as rank
    FROM scores
    WHERE game_id = ? AND score > (
      SELECT MAX(score) FROM scores WHERE user_id = ? AND game_id = ?
    )
  `).get(gameId, req.userId, gameId);

  res.json({
    rank: rank.rank,
    best_score: userBest.best_score
  });
});

module.exports = router;
