const express = require('express');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/settings - Get user settings
router.get('/', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const settings = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(req.userId);

  if (!settings) {
    // Create defaults
    db.prepare('INSERT OR IGNORE INTO settings (user_id) VALUES (?)').run(req.userId);
    return res.json({ user_id: req.userId, sound: 1, music: 1, difficulty: 'medium', language: 'en' });
  }

  res.json(settings);
});

// PUT /api/settings - Update user settings
router.put('/', authenticate, (req, res) => {
  const db = req.app.locals.db;
  const { sound, music, difficulty, language } = req.body;

  const validDifficulties = ['easy', 'medium', 'hard'];
  const validLanguages = ['en', 'es', 'fr', 'de', 'hi', 'ja', 'ko', 'zh'];

  if (difficulty && !validDifficulties.includes(difficulty)) {
    return res.status(400).json({ error: 'Invalid difficulty. Use: easy, medium, hard' });
  }
  if (language && !validLanguages.includes(language)) {
    return res.status(400).json({ error: 'Invalid language code' });
  }

  // Upsert
  db.prepare(`
    INSERT INTO settings (user_id, sound, music, difficulty, language)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      sound = COALESCE(?, settings.sound),
      music = COALESCE(?, settings.music),
      difficulty = COALESCE(?, settings.difficulty),
      language = COALESCE(?, settings.language)
  `).run(
    req.userId,
    sound !== undefined ? (sound ? 1 : 0) : 1,
    music !== undefined ? (music ? 1 : 0) : 1,
    difficulty || 'medium',
    language || 'en',
    sound !== undefined ? (sound ? 1 : 0) : null,
    music !== undefined ? (music ? 1 : 0) : null,
    difficulty || null,
    language || null
  );

  const settings = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(req.userId);
  res.json(settings);
});

module.exports = router;
