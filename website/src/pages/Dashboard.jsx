import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const GAMES = [
  {
    id: 'dog-chase',
    title: 'Dog Chase',
    description: 'Race your bike down the street while dodging relentless street dogs. Can you outrun them all?',
    emoji: '🏍️',
    bannerClass: 'dog-chase',
    path: '/games/dog-chase',
  },
  {
    id: 'pen-battle',
    title: 'Pen Battle',
    description: 'Aim, strike, and push your opponent\'s pen off the board in this physics-powered duel!',
    emoji: '✏️',
    bannerClass: 'pen-battle',
    path: '/games/pen-battle',
  },
  {
    id: 'balancing',
    title: 'Balancing Challenge',
    description: 'Keep the object balanced on your head while dodging mosquitoes, wind, and slippery surprises!',
    emoji: '⚖️',
    bannerClass: 'balancing',
    path: '/games/balancing',
  },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [achievements, setAchievements] = useState([]);
  const [progress, setProgress] = useState({});

  useEffect(() => {
    api.get('/achievements').then(r => setAchievements(r.data)).catch(() => {});
    api.get('/progress').then(r => setProgress(r.data)).catch(() => {});
  }, []);

  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <h1>Welcome back, {user?.username}! 👋</h1>
        <p>Ready to play? Pick a game and start competing.</p>
      </div>

      {/* Stats */}
      <div className="stats-grid stagger-children">
        <div className="glass-card stat-card animate-fade">
          <div className="stat-icon">🏆</div>
          <div className="stat-value">{user?.total_score?.toLocaleString() || 0}</div>
          <div className="stat-label">Total Score</div>
        </div>
        <div className="glass-card stat-card animate-fade">
          <div className="stat-icon">🎮</div>
          <div className="stat-value">{user?.games_played || 0}</div>
          <div className="stat-label">Games Played</div>
        </div>
        <div className="glass-card stat-card animate-fade">
          <div className="stat-icon">⭐</div>
          <div className="stat-value">{unlockedCount}</div>
          <div className="stat-label">Achievements</div>
        </div>
        <div className="glass-card stat-card animate-fade">
          <div className="stat-icon">🔥</div>
          <div className="stat-value">
            {Object.values(progress).reduce((max, p) => Math.max(max, p.current_level || 1), 1)}
          </div>
          <div className="stat-label">Best Level</div>
        </div>
      </div>

      {/* Games Grid */}
      <h2 style={{ marginBottom: '20px', fontSize: '1.3rem' }}>🕹️ Games</h2>
      <div className="grid-3 stagger-children">
        {GAMES.map(game => {
          const prog = progress[game.id];
          return (
            <div key={game.id} className="glass-card game-card animate-fade">
              <div className={`game-card-banner ${game.bannerClass}`}>
                {game.emoji}
              </div>
              <div className="game-card-body">
                <h3>{game.title}</h3>
                {prog && (
                  <span className="badge badge-primary" style={{ marginBottom: '8px', display: 'inline-block' }}>
                    Level {prog.current_level}
                  </span>
                )}
                <p>{game.description}</p>
                <div className="game-card-actions">
                  <Link to={game.path} className="btn btn-primary btn-sm">
                    {prog ? '▶ Resume' : '🎮 Play'}
                  </Link>
                  <Link to={`/leaderboard?game=${game.id}`} className="btn btn-secondary btn-sm">
                    🏆 Ranks
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Achievement preview */}
      {achievements.length > 0 && (
        <div style={{ marginTop: '40px' }}>
          <h2 style={{ marginBottom: '20px', fontSize: '1.3rem' }}>
            🏅 Recent Achievements
          </h2>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {achievements.filter(a => a.unlocked).slice(0, 6).map(a => (
              <div key={a.key} className="badge badge-gold" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
                {a.icon} {a.title}
              </div>
            ))}
            {unlockedCount === 0 && (
              <p style={{ color: 'var(--color-text-dim)', fontSize: '0.9rem' }}>
                Play games to unlock achievements! 🎯
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
