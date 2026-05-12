import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const GAME_TABS = [
  { id: 'dog-chase', label: '🏍️ Dog Chase' },
  { id: 'pen-battle', label: '✏️ Pen Battle' },
  { id: 'balancing', label: '⚖️ Balancing' },
];

export default function Leaderboard() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [activeGame, setActiveGame] = useState(searchParams.get('game') || 'dog-chase');
  const [data, setData] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/leaderboard/${activeGame}`),
      api.get(`/leaderboard/${activeGame}/rank`),
    ]).then(([lb, rank]) => {
      setData(lb.data);
      setUserRank(rank.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [activeGame]);

  const getRankEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <h1>🏆 Leaderboard</h1>
        <p>See who dominates the Street Arcade</p>
      </div>

      {/* Game tabs */}
      <div className="leaderboard-tabs">
        {GAME_TABS.map(tab => (
          <button
            key={tab.id}
            className={`leaderboard-tab ${activeGame === tab.id ? 'active' : ''}`}
            onClick={() => setActiveGame(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* User rank card */}
      {userRank && userRank.rank && (
        <div className="glass-card" style={{
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          padding: '16px 24px',
          borderLeft: '3px solid var(--color-primary)'
        }}>
          <div style={{ fontSize: '2rem' }}>{getRankEmoji(userRank.rank)}</div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
              Your Rank
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800', fontFamily: 'var(--font-heading)' }}>
              #{userRank.rank}
            </div>
          </div>
          <div style={{ marginLeft: 'auto' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
              Best Score
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--color-accent-gold)' }}>
              {userRank.best_score?.toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="spinner" />
      ) : data.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🏜️</div>
          <h3>No scores yet</h3>
          <p style={{ color: 'var(--color-text-muted)' }}>Be the first to play and claim the top spot!</p>
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Player</th>
                <th>Best Score</th>
                <th>Games</th>
                <th>Top Level</th>
              </tr>
            </thead>
            <tbody>
              {data.map(entry => (
                <tr key={entry.user_id} className={entry.user_id === user?.id ? 'current-user' : ''}>
                  <td className={`rank-cell ${entry.rank <= 3 ? `rank-${entry.rank}` : ''}`}>
                    {getRankEmoji(entry.rank)}
                  </td>
                  <td>
                    <div className="player-cell">
                      <span style={{ fontSize: '1.2rem' }}>{entry.avatar_url || '🎮'}</span>
                      <span style={{ fontWeight: entry.user_id === user?.id ? '700' : '400' }}>
                        {entry.username}
                        {entry.user_id === user?.id && ' (You)'}
                      </span>
                    </div>
                  </td>
                  <td style={{ fontWeight: '700', color: 'var(--color-accent-gold)' }}>
                    {entry.best_score?.toLocaleString()}
                  </td>
                  <td>{entry.games_played}</td>
                  <td>{entry.highest_level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
