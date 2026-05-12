import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { logout } = useAuth();
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get('/settings').then(r => setSettings(r.data)).catch(() => {});
  }, []);

  const handleToggle = (key) => {
    setSettings(prev => ({ ...prev, [key]: prev[key] ? 0 : 1 }));
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/settings', {
        sound: settings.sound,
        music: settings.music,
        difficulty: settings.difficulty,
        language: settings.language,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch { /* silent */ }
    setSaving(false);
  };

  if (!settings) return <div className="spinner" />;

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <h1>⚙️ Settings</h1>
        <p>Customize your arcade experience</p>
      </div>

      <div className="glass-card" style={{ maxWidth: '600px' }}>
        {/* Audio */}
        <div className="settings-section">
          <h3>🔊 Audio</h3>
          <div className="settings-row">
            <div className="settings-label">
              <span>Sound Effects</span>
              <span>In-game sound effects and UI sounds</span>
            </div>
            <button
              className={`toggle ${settings.sound ? 'active' : ''}`}
              onClick={() => handleToggle('sound')}
            />
          </div>
          <div className="settings-row">
            <div className="settings-label">
              <span>Music</span>
              <span>Background music during gameplay</span>
            </div>
            <button
              className={`toggle ${settings.music ? 'active' : ''}`}
              onClick={() => handleToggle('music')}
            />
          </div>
        </div>

        {/* Gameplay */}
        <div className="settings-section">
          <h3>🎮 Gameplay</h3>
          <div className="settings-row">
            <div className="settings-label">
              <span>Difficulty</span>
              <span>Affects game challenge level</span>
            </div>
            <select
              className="settings-select"
              value={settings.difficulty}
              onChange={e => handleChange('difficulty', e.target.value)}
            >
              <option value="easy">😊 Easy</option>
              <option value="medium">😎 Medium</option>
              <option value="hard">🔥 Hard</option>
            </select>
          </div>
          <div className="settings-row">
            <div className="settings-label">
              <span>Language</span>
              <span>Display language preference</span>
            </div>
            <select
              className="settings-select"
              value={settings.language}
              onChange={e => handleChange('language', e.target.value)}
            >
              <option value="en">🇺🇸 English</option>
              <option value="es">🇪🇸 Español</option>
              <option value="fr">🇫🇷 Français</option>
              <option value="de">🇩🇪 Deutsch</option>
              <option value="hi">🇮🇳 हिंदी</option>
              <option value="ja">🇯🇵 日本語</option>
              <option value="ko">🇰🇷 한국어</option>
              <option value="zh">🇨🇳 中文</option>
            </select>
          </div>
        </div>

        {/* Save */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '⏳ Saving...' : saved ? '✅ Saved!' : '💾 Save Settings'}
          </button>
        </div>

        {/* Account */}
        <div className="settings-section" style={{ marginTop: '40px' }}>
          <h3>🔐 Account</h3>
          <div className="settings-row">
            <div className="settings-label">
              <span>Sign Out</span>
              <span>Log out of your account on this device</span>
            </div>
            <button className="btn btn-danger btn-sm" onClick={logout}>
              🚪 Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
