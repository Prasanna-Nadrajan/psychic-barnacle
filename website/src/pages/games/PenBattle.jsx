import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PenBattleEngine } from '../../games/pen-battle/engine';
import api from '../../api/client';

export default function PenBattle() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [phase, setPhase] = useState('menu');
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [round, setRound] = useState(1);
  const [turn, setTurn] = useState(1);
  const [mode, setMode] = useState('ai');
  const [difficulty, setDifficulty] = useState('medium');
  const [winner, setWinner] = useState(null);

  useEffect(() => () => engineRef.current?.destroy(), []);

  const startGame = () => {
    setPhase('playing');
    setScores({ p1: 0, p2: 0 });
    setRound(1);
    setWinner(null);
    setTimeout(() => {
      if (!canvasRef.current) return;
      engineRef.current?.destroy();
      const engine = new PenBattleEngine(canvasRef.current, {
        mode,
        difficulty,
        rounds: 5,
        onScoreUpdate: (s, r, t) => { setScores({ ...s }); setRound(r); setTurn(t); },
        onGameOver: (s, w) => {
          setScores({ ...s }); setWinner(w); setPhase('gameover');
          const score = w === 1 ? s.p1 * 200 : s.p2 * 200;
          api.post('/scores', { game_id: 'pen-battle', score, level: 1 }).catch(() => {});
          if (w === 1) {
            api.post('/achievements', { achievement_key: 'pen_battle_win' }).catch(() => {});
          }
        },
      });
      engineRef.current = engine;
      engine.start();
    }, 50);
  };

  return (
    <div className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <Link to="/dashboard" className="btn btn-secondary btn-sm">← Back</Link>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>✏️ Pen Battle</h1>
        {phase === 'playing' && (
          <span className="badge badge-primary">Round {round}/5 · {mode === 'ai' ? `Difficulty: ${difficulty}` : 'Local 2P'}</span>
        )}
      </div>

      <div className="game-container">
        {phase === 'playing' && (
          <div className="game-hud">
            <div className="hud-item">🟣 P1: <span className="hud-value">{scores.p1}</span></div>
            <div className="hud-item">Round <span className="hud-value">{round}</span>/5</div>
            <div className="hud-item">🔴 {mode === 'ai' ? 'AI' : 'P2'}: <span className="hud-value">{scores.p2}</span></div>
            <div className="hud-item" style={{ fontSize: '0.8rem' }}>
              {turn === 1 ? '🟣 P1 aims' : `🔴 ${mode === 'ai' ? 'AI aiming' : 'P2 aims'}`}
            </div>
          </div>
        )}

        <div className="game-canvas-wrapper" style={{ aspectRatio: '1/1', maxWidth: '600px' }}>
          <canvas ref={canvasRef} />

          {phase === 'menu' && (
            <div className="game-overlay">
              <div style={{ fontSize: '4rem' }}>✏️</div>
              <h2>Pen Battle</h2>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  Mode
                  <select className="settings-select" value={mode} onChange={e => setMode(e.target.value)}>
                    <option value="ai">🤖 vs AI</option>
                    <option value="local">👥 Local 2P</option>
                  </select>
                </label>
                {mode === 'ai' && (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                    Difficulty
                    <select className="settings-select" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                      <option value="easy">😊 Easy</option>
                      <option value="medium">😎 Medium</option>
                      <option value="hard">🔥 Hard</option>
                    </select>
                  </label>
                )}
              </div>
              <p className="game-controls-hint">
                🖱️ Drag from your pen to aim · Release to strike<br/>
                ⚡ Build boost by colliding · Use when boost meter is full
              </p>
              <button className="btn btn-primary btn-lg animate-glow" onClick={startGame}>
                ✏️ Start Battle!
              </button>
            </div>
          )}

          {phase === 'gameover' && (
            <div className="game-overlay">
              <div style={{ fontSize: '3rem' }}>
                {winner === 1 ? '🏆' : winner === 2 ? '😤' : '🤝'}
              </div>
              <h2>
                {winner === 1 ? 'You Win!' : winner === 2 ? `${mode === 'ai' ? 'AI' : 'P2'} Wins!` : 'Draw!'}
              </h2>
              <div style={{ display: 'flex', gap: '24px', fontSize: '1.5rem', fontWeight: '800' }}>
                <span style={{ color: 'var(--color-primary-light)' }}>🟣 {scores.p1}</span>
                <span>vs</span>
                <span style={{ color: 'var(--color-accent-pink)' }}>🔴 {scores.p2}</span>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-primary" onClick={startGame}>🔄 Rematch</button>
                <Link to="/leaderboard?game=pen-battle" className="btn btn-secondary">🏆 Leaderboard</Link>
              </div>
            </div>
          )}
        </div>

        {phase !== 'playing' && (
          <div className="glass-card" style={{ maxWidth: 620, width: '100%' }}>
            <h3 style={{ marginBottom: '12px', fontSize: '1rem' }}>How to Play</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              <div>🖱️ <b>Drag from pen</b> — Set aim and power</div>
              <div>🔵 <b>Release</b> — Strike the opponent</div>
              <div>⚡ <b>Booster</b> — Fills on collisions, 1.5× power</div>
              <div>🏆 <b>Win</b> — Push opponent's pen off board</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
