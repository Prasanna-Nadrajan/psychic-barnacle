import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [achievements, setAchievements] = useState([]);
  const [scores, setScores] = useState({});
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username || '');
  const [avatar, setAvatar] = useState(user?.avatar_url || '');
  const [saving, setSaving] = useState(false);

  const avatarOptions = ['🎮', '🕹️', '🏍️', '✏️', '⚖️', '🎯', '🔥', '⭐', '🚀', '💎', '🐉', '🦊', '🐸', '🦁', '🐺'];

  useEffect(() => {
    api.get('/achievements').then(r => setAchievements(r.data)).catch(() => {});
    // Fetch best scores per game
    Promise.all([
      api.get('/scores/dog-chase'),
      api.get('/scores/pen-battle'),
      api.get('/scores/balancing'),
    ]).then(([dc, pb, bl]) => {
      setScores({
        'dog-chase': dc.data,
        'pen-battle': pb.data,
        'balancing': bl.data,
      });
    }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/users/me', { username, avatar_url: avatar });
      await refreshUser();
      setEditing(false);
    } catch { /* silent */ }
    setSaving(false);
  };

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <h1>Player Profile</h1>
      </div>

      {/* Profile header */}
      <div className="glass-card" style={{ marginBottom: '32px' }}>
        <div className="profile-header">
          <div className="profile-avatar">{user?.avatar_url || '🎮'}</div>
          <div className="profile-info">
            {editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="input-group">
                  <label>Username</label>
                  <input
                    className="input-field"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    maxLength={20}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'block', marginBottom: '8px' }}>
                    Avatar
                  </label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {avatarOptions.map(a => (
                      <button
                        key={a}
                        onClick={() => setAvatar(a)}
                        style={{
                          fontSize: '1.5rem',
                          padding: '6px',
                          borderRadius: '8px',
                          background: avatar === a ? 'rgba(124,58,237,0.3)' : 'rgba(255,255,255,0.05)',
                          border: avatar === a ? '2px solid var(--color-primary)' : '2px solid transparent',
                          cursor: 'pointer',
                        }}
                      >{a}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-success btn-sm" onClick={handleSave} disabled={saving}>
                    {saving ? '⏳' : '✅'} Save
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2>{user?.username}</h2>
                <p>{user?.email}</p>
                <p style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                  Member since {new Date(user?.created_at).toLocaleDateString()}
                </p>
                <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)} style={{ marginTop: '8px' }}>
                  ✏️ Edit Profile
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: '32px' }}>
        <div className="glass-card stat-card">
          <div className="stat-icon">🏆</div>
          <div className="stat-value">{user?.total_score?.toLocaleString() || 0}</div>
          <div className="stat-label">Total Score</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon">🎮</div>
          <div className="stat-value">{user?.games_played || 0}</div>
          <div className="stat-label">Games Played</div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-value">{achievements.filter(a => a.unlocked).length}</div>
          <div className="stat-label">Achievements</div>
        </div>
      </div>

      {/* Score history by game */}
      <h2 style={{ marginBottom: '20px', fontSize: '1.3rem' }}>📊 Score History</h2>
      <div className="grid-3" style={{ marginBottom: '32px' }}>
        {Object.entries(scores).map(([gameId, data]) => (
          <div key={gameId} className="glass-card">
            <h3 style={{ marginBottom: '12px', textTransform: 'capitalize' }}>
              {gameId === 'dog-chase' ? '🏍️' : gameId === 'pen-battle' ? '✏️' : '⚖️'}{' '}
              {gameId.replace('-', ' ')}
            </h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span className="badge badge-gold">Best: {data.best_score}</span>
              <span className="badge badge-primary">Games: {data.total_games}</span>
            </div>
            {data.scores?.slice(0, 5).map((s, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '6px 0', borderBottom: '1px solid var(--color-border-light)',
                fontSize: '0.85rem'
              }}>
                <span>Level {s.level}</span>
                <span style={{ color: 'var(--color-primary-light)', fontWeight: '600' }}>{s.score}</span>
              </div>
            ))}
            {(!data.scores || data.scores.length === 0) && (
              <p style={{ color: 'var(--color-text-dim)', fontSize: '0.85rem' }}>No scores yet</p>
            )}
          </div>
        ))}
      </div>

      {/* Achievements grid */}
      <h2 style={{ marginBottom: '20px', fontSize: '1.3rem' }}>🏅 Achievements</h2>
      <div className="achievement-grid">
        {achievements.map(a => (
          <div key={a.key} className={`achievement-card ${a.unlocked ? 'unlocked' : 'locked'}`}>
            <div className="achievement-icon">{a.icon}</div>
            <div className="achievement-info">
              <h4>{a.title}</h4>
              <p>{a.description}</p>
              {a.unlocked && (
                <span style={{ fontSize: '0.7rem', color: 'var(--color-accent-gold)' }}>
                  ✅ Unlocked
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
