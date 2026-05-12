const express = require('express');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/me
router.get('/me', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const user = db.prepare(
    'SELECT id, username, email, avatar_url, total_score, games_played, created_at FROM users WHERE id = ?'
  ).get(req.userId);

  if (!user) return res.status(404).json({ error: 'User not found' });

  // Get achievement count
  const achievements = db.prepare(
    'SELECT COUNT(*) as count FROM achievements WHERE user_id = ?'
  ).get(req.userId);

  // Get recent scores
  const recentScores = db.prepare(
    'SELECT game_id, score, level, completion_time, created_at FROM scores WHERE user_id = ? ORDER BY created_at DESC LIMIT 10'
  ).all(req.userId);

  res.json({
    ...user,
    achievement_count: achievements.count,
    recent_scores: recentScores
  });
});

// PUT /api/users/me
router.put('/me', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { username, avatar_url } = req.body;

  if (username) {
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: 'Username must be 3-20 characters' });
    }
    const existing = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, req.userId);
    if (existing) {
      return res.status(409).json({ error: 'Username already taken' });
    }
  }

  const updates = [];
  const values = [];

  if (username) { updates.push('username = ?'); values.push(username); }
  if (avatar_url !== undefined) { updates.push('avatar_url = ?'); values.push(avatar_url); }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  values.push(req.userId);
  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const user = db.prepare(
    'SELECT id, username, email, avatar_url, total_score, games_played, created_at FROM users WHERE id = ?'
  ).get(req.userId);

  res.json(user);
});

module.exports = router;
