import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DogChaseEngine } from '../../games/dog-chase/engine';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function DogChase() {
  const { user } = useAuth();
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [phase, setPhase] = useState('menu'); // menu | playing | gameover | win
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [targetDist, setTargetDist] = useState(500);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [finalScore, setFinalScore] = useState(0);

  const LEVELS = ['City Street', 'Highway', 'Village Road', 'Night Run', 'Final Chase'];

  useEffect(() => {
    // Load saved progress
    api.get('/progress/dog-chase').then(r => {
      if (r.data.current_level) setLevel(r.data.current_level);
    }).catch(() => {});
    return () => { engineRef.current?.destroy(); };
  }, []);

  const startGame = () => {
    setPhase('playing');
    setScore(0); setDistance(0); setLives(3);
    setTimeout(() => {
      if (!canvasRef.current) return;
      engineRef.current?.destroy();
      const engine = new DogChaseEngine(canvasRef.current, {
        level,
        difficulty: 'medium',
        onScoreUpdate: (s, d, td, lv) => {
          setScore(s); setDistance(Math.floor(d)); setTargetDist(td); setLives(lv);
        },
        onGameOver: (s) => { setFinalScore(s); setPhase('gameover'); submitScore(s); },
        onLevelComplete: (lvl, s) => { setFinalScore(s); setPhase('win'); submitScore(s, lvl); },
      });
      engineRef.current = engine;
      engine.start();
    }, 50);
  };

  const submitScore = async (s, lvl) => {
    try {
      await api.post('/scores', { game_id: 'dog-chase', score: s, level: lvl || level });
      // Unlock achievement on first play
      await api.post('/achievements', { achievement_key: 'first_game' }).catch(() => {});
      if (s >= 100) await api.post('/achievements', { achievement_key: 'score_100' }).catch(() => {});
      if (lvl) {
        await api.post('/achievements', { achievement_key: 'dog_chase_escape' }).catch(() => {});
        await api.post('/progress', { game_id: 'dog-chase', current_level: Math.min((lvl || level) + 1, 5) });
      }
    } catch { /* silent */ }
  };

  const nextLevel = () => {
    const nl = Math.min(level + 1, 5);
    setLevel(nl);
    setPhase('menu');
  };

  return (
    <div className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <Link to="/dashboard" className="btn btn-secondary btn-sm">← Back</Link>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>🏍️ Dog Chase</h1>
        <span className="badge badge-primary">Level {level} — {LEVELS[level - 1]}</span>
      </div>

      <div className="game-container">
        {/* HUD when playing */}
        {phase === 'playing' && (
          <div className="game-hud">
            <div className="hud-item">🏃 <span className="hud-value">{distance}m</span> / {targetDist}m</div>
            <div className="hud-item">⭐ <span className="hud-value">{score}</span></div>
            <div className="hud-item">❤️ <span className="hud-value">{'❤'.repeat(lives)}</span></div>
          </div>
        )}

        {/* Canvas */}
        <div className="game-canvas-wrapper" style={{ aspectRatio: '8/5' }}>
          <canvas ref={canvasRef} />

          {/* Menu overlay */}
          {phase === 'menu' && (
            <div className="game-overlay">
              <div style={{ fontSize: '4rem' }}>🏍️</div>
              <h2>Dog Chase</h2>
              <p className="game-controls-hint">
                🖱️ Click to boost · ↑ Up/Down arrows to change lanes · Space to jump<br/>
                📱 Tap to boost · Swipe up to jump
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                Level {level}: {LEVELS[level - 1]} · Reach {[500,800,1100,1500,2000][level-1]}m
              </p>
              <button className="btn btn-primary btn-lg animate-glow" onClick={startGame}>
                🎮 Start Running!
              </button>
            </div>
          )}

          {/* Game Over */}
          {phase === 'gameover' && (
            <div className="game-overlay">
              <div style={{ fontSize: '3rem' }}>🐕 Caught!</div>
              <h2>Game Over</h2>
              <div className="final-score">{finalScore}</div>
              <p style={{ color: 'var(--color-text-muted)' }}>Score submitted to leaderboard!</p>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-primary" onClick={startGame}>🔄 Try Again</button>
                <Link to="/leaderboard?game=dog-chase" className="btn btn-secondary">🏆 Leaderboard</Link>
              </div>
            </div>
          )}

          {/* Level Win */}
          {phase === 'win' && (
            <div className="game-overlay">
              <div style={{ fontSize: '3rem' }}>🎉</div>
              <h2>Level Complete!</h2>
              <div className="final-score">{finalScore}</div>
              <div style={{ display: 'flex', gap: '12px' }}>
                {level < 5 && <button className="btn btn-success" onClick={nextLevel}>▶ Next Level</button>}
                <button className="btn btn-secondary" onClick={startGame}>🔄 Replay</button>
                <Link to="/dashboard" className="btn btn-secondary">🏠 Home</Link>
              </div>
            </div>
          )}
        </div>

        {/* Controls reference */}
        {phase !== 'playing' && (
          <div className="glass-card" style={{ maxWidth: 800, width: '100%' }}>
            <h3 style={{ marginBottom: '12px', fontSize: '1rem' }}>How to Play</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              <div>🖱️ <b>Click / Tap</b> — Boost speed</div>
              <div>⬆️⬇️ <b>Arrow Keys / Swipe</b> — Switch lanes</div>
              <div>⎵ <b>Space</b> — Jump over dogs</div>
              <div>❤️ <b>3 lives</b> — Getting caught loses a life</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
