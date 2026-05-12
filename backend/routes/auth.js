const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { generateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const db = req.app.locals.db;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: 'Username must be 3-20 characters' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check existing
    const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
    if (existing) {
      return res.status(409).json({ error: 'Username or email already taken' });
    }

    const id = uuidv4();
    const password_hash = await bcrypt.hash(password, 12);
    const avatars = ['🎮', '🕹️', '🏍️', '✏️', '⚖️', '🎯', '🔥', '⭐', '🚀', '💎'];
    const avatar_url = avatars[Math.floor(Math.random() * avatars.length)];

    db.prepare(
      'INSERT INTO users (id, username, email, password_hash, avatar_url) VALUES (?, ?, ?, ?, ?)'
    ).run(id, username, email, password_hash, avatar_url);

    // Create default settings
    db.prepare('INSERT INTO settings (user_id) VALUES (?)').run(id);

    const token = generateToken(id, username);

    res.status(201).json({
      token,
      user: { id, username, email, avatar_url, total_score: 0, games_played: 0 }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = req.app.locals.db;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = db.prepare(
      'SELECT id, username, email, password_hash, avatar_url, total_score, games_played, created_at FROM users WHERE email = ?'
    ).get(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user.id, user.username);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar_url: user.avatar_url,
        total_score: user.total_score,
        games_played: user.games_played,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
