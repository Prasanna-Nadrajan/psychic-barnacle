import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BalancingEngine } from '../../games/balancing/engine';
import api from '../../api/client';

export default function BalancingChallenge() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [phase, setPhase] = useState('menu');
  const [timeLeft, setTimeLeft] = useState(15);
  const [duration, setDuration] = useState(15);
  const [level, setLevel] = useState(1);
  const [finalScore, setFinalScore] = useState(0);

  const LEVEL_NAMES = ['Book', 'Vase', 'Pot', 'Lamp', 'Pyramid'];
  const LEVEL_OBSTACLES = [
    'No obstacles — just balance!',
    'Mosquito distractions',
    'Mosquito + Sunlight flashes',
    'Mosquito + Sunlight + Oil (slippery!)',
    'All obstacles + Random wind gusts',
  ];

  useEffect(() => {
    api.get('/progress/balancing').then(r => {
      if (r.data.current_level) setLevel(r.data.current_level);
    }).catch(() => {});
    return () => engineRef.current?.destroy();
  }, []);

  const startGame = () => {
    setPhase('playing');
    setTimeout(() => {
      if (!canvasRef.current) return;
      engineRef.current?.destroy();
      const engine = new BalancingEngine(canvasRef.current, {
        level,
        difficulty: 'medium',
        onTimeUpdate: (t, d) => { setTimeLeft(t); setDuration(d); },
        onGameOver: (s) => { setFinalScore(s); setPhase('gameover'); submitScore(s); },
        onWin: (lvl, s) => { setFinalScore(s); setPhase('win'); submitScore(s, lvl); },
      });
      engineRef.current = engine;
      engine.start();
    }, 50);
  };

  const submitScore = async (s, lvl) => {
    try {
      await api.post('/scores', { game_id: 'balancing', score: s, level: lvl || level });
      await api.post('/achievements', { achievement_key: 'first_game' }).catch(() => {});
      if (s >= 50) await api.post('/achievements', { achievement_key: 'balance_30s' }).catch(() => {});
      if (lvl) {
        await api.post('/progress', { game_id: 'balancing', current_level: Math.min((lvl || level) + 1, 5) });
      }
    } catch { /* silent */ }
  };

  const nextLevel = () => {
    setLevel(l => Math.min(l + 1, 5));
    setPhase('menu');
  };

  const pct = timeLeft / (duration || 1);
  const timerColor = pct > 0.5 ? '#10b981' : pct > 0.2 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <Link to="/dashboard" className="btn btn-secondary btn-sm">← Back</Link>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>⚖️ Balancing Challenge</h1>
        <span className="badge badge-success">Level {level} — {LEVEL_NAMES[level - 1]}</span>
      </div>

      <div className="game-container">
        {phase === 'playing' && (
          <div className="game-hud">
            <div className="hud-item">
              ⏱️ <span className="hud-value" style={{ color: timerColor }}>{Math.ceil(timeLeft)}s</span>
            </div>
            <div className="hud-item" style={{ flexGrow: 1, maxWidth: '200px' }}>
              <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pct * 100}%`, height: '100%',
                  background: timerColor, borderRadius: '4px',
                  transition: 'background 0.3s',
                }} />
              </div>
            </div>
          </div>
        )}

        <div className="game-canvas-wrapper" style={{ aspectRatio: '5/6', maxWidth: '450px' }}>
          <canvas ref={canvasRef} />

          {phase === 'menu' && (
            <div className="game-overlay">
              <div style={{ fontSize: '4rem' }}>⚖️</div>
              <h2>Balancing Challenge</h2>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                <b>Level {level}: {LEVEL_NAMES[level - 1]}</b><br/>
                {LEVEL_OBSTACLES[level - 1]}
              </p>
              <p className="game-controls-hint">
                🖱️ Move mouse left/right to counterbalance<br/>
                📱 Tilt device or touch-drag to balance
              </p>
              <button className="btn btn-success btn-lg animate-glow" onClick={startGame}>
                ⚖️ Start Balancing!
              </button>
            </div>
          )}

          {phase === 'gameover' && (
            <div className="game-overlay">
              <div style={{ fontSize: '3rem' }}>💥</div>
              <h2>Object Fell!</h2>
              <div className="final-score">{finalScore}</div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-primary" onClick={startGame}>🔄 Try Again</button>
                <Link to="/leaderboard?game=balancing" className="btn btn-secondary">🏆 Leaderboard</Link>
              </div>
            </div>
          )}

          {phase === 'win' && (
            <div className="game-overlay">
              <div style={{ fontSize: '3rem' }}>🎉</div>
              <h2>Perfectly Balanced!</h2>
              <div className="final-score">{finalScore}</div>
              <div style={{ display: 'flex', gap: '12px' }}>
                {level < 5 && <button className="btn btn-success" onClick={nextLevel}>▶ Next Level</button>}
                <button className="btn btn-secondary" onClick={startGame}>🔄 Replay</button>
                <Link to="/dashboard" className="btn btn-secondary">🏠 Home</Link>
              </div>
            </div>
          )}
        </div>

        {phase !== 'playing' && (
          <div className="glass-card" style={{ maxWidth: 450, width: '100%' }}>
            <h3 style={{ marginBottom: '12px', fontSize: '1rem' }}>Obstacles by Level</h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {LEVEL_OBSTACLES.map((o, i) => (
                <div key={i} style={{ padding: '6px', borderRadius: '6px', background: i + 1 === level ? 'rgba(16,185,129,0.1)' : 'transparent', border: i + 1 === level ? '1px solid rgba(16,185,129,0.3)' : '1px solid transparent' }}>
                  Lv{i + 1} — {LEVEL_NAMES[i]}: {o}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
