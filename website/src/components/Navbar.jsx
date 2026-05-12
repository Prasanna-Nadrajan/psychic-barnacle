import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const links = [
    { to: '/dashboard', label: '🏠 Home' },
    { to: '/leaderboard', label: '🏆 Leaderboard' },
    { to: '/profile', label: '👤 Profile' },
    { to: '/settings', label: '⚙️ Settings' },
  ];

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        🕹️ <span>Street Arcade</span>
      </Link>

      <button className="nav-toggle" onClick={() => setOpen(!open)}>
        {open ? '✕' : '☰'}
      </button>

      <div className={`navbar-links ${open ? 'open' : ''}`}>
        {links.map(l => (
          <Link
            key={l.to}
            to={l.to}
            className={location.pathname === l.to ? 'active' : ''}
            onClick={() => setOpen(false)}
          >
            {l.label}
          </Link>
        ))}
      </div>

      <div className="navbar-user">
        <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          {user?.username}
        </span>
        <div className="navbar-avatar" title={user?.username}>
          {user?.avatar_url || '🎮'}
        </div>
        <button className="btn btn-sm btn-secondary" onClick={logout}>
          Logout
        </button>
      </div>
    </nav>
  );
}
