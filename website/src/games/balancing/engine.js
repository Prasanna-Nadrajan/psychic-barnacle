// Balancing Challenge — Steady-Hand Game Engine
// Player tilts/swipes to balance an object on a character's head

export class BalancingEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 500;
    this.height = 600;
    this.difficulty = options.difficulty || 'medium';
    this.level = options.level || 1;
    this.onTimeUpdate = options.onTimeUpdate || (() => {});
    this.onGameOver = options.onGameOver || (() => {});
    this.onWin = options.onWin || (() => {});

    // Level config
    this.levels = [
      { duration: 15, obstacles: [], balanceRange: 60, shakeFreq: 0, name: 'Book' },
      { duration: 25, obstacles: ['mosquito'], balanceRange: 50, shakeFreq: 0.01, name: 'Vase' },
      { duration: 35, obstacles: ['mosquito', 'sunlight'], balanceRange: 40, shakeFreq: 0.02, name: 'Pot' },
      { duration: 50, obstacles: ['mosquito', 'sunlight', 'oil'], balanceRange: 30, shakeFreq: 0.04, name: 'Lamp' },
      { duration: 60, obstacles: ['mosquito', 'sunlight', 'oil', 'wind'], balanceRange: 25, shakeFreq: 0.06, name: 'Pyramid' },
    ];

    const diffMod = { easy: 1.4, medium: 1.0, hard: 0.65 }[this.difficulty] || 1;
    this.config = this.levels[Math.min(this.level - 1, this.levels.length - 1)];
    this.targetDuration = this.config.duration * diffMod;
    this.balanceRange = this.config.balanceRange * diffMod;

    // State
    this.running = false;
    this.won = false;
    this.lost = false;
    this.timeLeft = this.targetDuration;
    this.frameId = null;
    this.lastTime = 0;

    // Object on head — angle is how far it has tilted from centre
    this.obj = {
      angle: 0,           // radians, deviation from vertical
      angVel: 0,          // angular velocity
      x: this.width / 2, // head X
      y: 240,             // head Y (top of character head)
    };

    // Character sway
    this.charSway = 0;
    this.swayDir = 1;

    // Player input tilt (-1 to 1)
    this.playerTilt = 0;
    this.touchX = null;

    // Obstacles
    this.mosquito = { x: this.width / 2, y: 150, angle: 0, active: false, timer: 0, nextIn: 4 };
    this.sunFlash = { active: false, alpha: 0, timer: 0, nextIn: 6 };
    this.oilEffect = { active: false, timer: 0, nextIn: 8 };
    this.shakeTimer = 0;
    this.shakeOffset = { x: 0, y: 0 };

    // Particles (dandruff, hair)
    this.particles = [];
    this.particleTimer = 0;

    // DeviceOrientation
    this._onOrientation = (e) => {
      // gamma = left-right tilt (-90 to 90)
      this.playerTilt = Math.max(-1, Math.min(1, (e.gamma || 0) / 30));
    };

    this._bindInput();
    this._resize();
  }

  _resize() {
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  _bindInput() {
    // Mouse/touch drag for counter-tilt
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      this.playerTilt = ((x - rect.width / 2) / (rect.width / 2)) * 0.8;
    };
    this._onTouchMove = (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const x = e.touches[0].clientX - rect.left;
      this.playerTilt = ((x - rect.width / 2) / (rect.width / 2)) * 0.8;
    };
    this._onMouseLeave = () => { this.playerTilt = 0; };

    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.canvas.addEventListener('mouseleave', this._onMouseLeave);
    window.addEventListener('deviceorientation', this._onOrientation);
  }

  start() {
    this.running = true;
    this.won = false;
    this.lost = false;
    this.timeLeft = this.targetDuration;
    this.obj.angle = 0;
    this.obj.angVel = 0;
    this.particles = [];
    this.mosquito.timer = 0;
    this.mosquito.nextIn = 4;
    this.mosquito.active = false;
    this.sunFlash.active = false;
    this.sunFlash.nextIn = 6;
    this.oilEffect.active = false;
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  stop() {
    this.running = false;
    if (this.frameId) cancelAnimationFrame(this.frameId);
  }

  destroy() {
    this.stop();
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('touchmove', this._onTouchMove);
    this.canvas.removeEventListener('mouseleave', this._onMouseLeave);
    window.removeEventListener('deviceorientation', this._onOrientation);
  }

  _loop(timestamp) {
    if (!this.running) return;
    const dt = Math.min((timestamp - this.lastTime) / 16.67, 3);
    this.lastTime = timestamp;
    this._update(dt);
    this._draw();
    this.frameId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.timeLeft -= dt / 60;
    this.onTimeUpdate(Math.max(0, this.timeLeft), this.targetDuration);

    if (this.timeLeft <= 0) {
      this.won = true;
      this.running = false;
      this.onWin(this.level, Math.floor(this.targetDuration * 100));
      return;
    }

    const cfg = this.config;

    // Obstacles
    if (cfg.obstacles.includes('mosquito')) {
      this.mosquito.timer += dt / 60;
      if (!this.mosquito.active && this.mosquito.timer >= this.mosquito.nextIn) {
        this.mosquito.active = true;
        this.mosquito.timer = 0;
        this.mosquito.nextIn = 5 + Math.random() * 4;
      }
      if (this.mosquito.active) {
        this.mosquito.angle += 0.08 * dt;
        this.mosquito.x = this.width / 2 + Math.cos(this.mosquito.angle) * 80;
        this.mosquito.y = 180 + Math.sin(this.mosquito.angle * 1.3) * 40;
        // Mosquito distraction: nudge object tilt
        if (Math.random() < 0.02 * dt) {
          this.obj.angVel += (Math.random() - 0.5) * 0.015;
        }
        if (this.mosquito.timer > 3) this.mosquito.active = false;
      }
    }

    if (cfg.obstacles.includes('sunlight')) {
      this.sunFlash.timer += dt / 60;
      if (!this.sunFlash.active && this.sunFlash.timer >= this.sunFlash.nextIn) {
        this.sunFlash.active = true;
        this.sunFlash.alpha = 0;
        this.sunFlash.timer = 0;
        this.sunFlash.nextIn = 7 + Math.random() * 5;
      }
      if (this.sunFlash.active) {
        this.sunFlash.alpha = Math.sin(this.sunFlash.timer * Math.PI * 6) * 0.4;
        this.sunFlash.timer += dt / 60;
        if (this.sunFlash.timer > 1) { this.sunFlash.active = false; this.sunFlash.alpha = 0; }
      }
    }

    if (cfg.obstacles.includes('oil')) {
      // Oil makes player tilt less effective (slippery)
      this.oilEffect.timer += dt / 60;
      if (!this.oilEffect.active && this.oilEffect.timer >= this.oilEffect.nextIn) {
        this.oilEffect.active = true;
        this.oilEffect.timer = 0;
        this.oilEffect.nextIn = 9 + Math.random() * 6;
      }
      if (this.oilEffect.active && this.oilEffect.timer > 3) {
        this.oilEffect.active = false;
      }
    }

    // Wind obstacle
    if (cfg.obstacles.includes('wind')) {
      if (Math.random() < 0.005 * dt) {
        this.obj.angVel += (Math.random() - 0.5) * 0.04;
      }
    }

    // Random shakes
    if (cfg.shakeFreq > 0 && Math.random() < cfg.shakeFreq * dt) {
      this.obj.angVel += (Math.random() - 0.5) * 0.02;
      this.shakeOffset.x = (Math.random() - 0.5) * 6;
      this.shakeOffset.y = (Math.random() - 0.5) * 4;
    } else {
      this.shakeOffset.x *= 0.85;
      this.shakeOffset.y *= 0.85;
    }

    // Physics: inverted pendulum
    const gravity = 0.003 * dt;
    const oilMod = this.oilEffect.active ? 0.3 : 1;
    const control = -this.playerTilt * 0.006 * dt * oilMod;

    this.obj.angVel += gravity * Math.sin(this.obj.angle); // gravity pulls outward
    this.obj.angVel += control;                             // player counterbalance
    this.obj.angVel *= (1 - 0.04 * dt);                    // damping
    this.obj.angle += this.obj.angVel * dt;

    // Character sway
    this.charSway += 0.02 * this.swayDir * dt;
    if (Math.abs(this.charSway) > 3) this.swayDir *= -1;

    // Dandruff / hair particles
    this.particleTimer += dt;
    if (this.particleTimer > 15) {
      this.particleTimer = 0;
      if (Math.random() < 0.4) {
        this.particles.push({
          x: this.width / 2 + (Math.random() - 0.5) * 30,
          y: this.obj.y + 5,
          vx: (Math.random() - 0.5) * 1.5,
          vy: Math.random() * 1 + 0.3,
          life: 60 + Math.random() * 40,
          type: Math.random() < 0.5 ? 'dandruff' : 'hair',
          size: Math.random() * 3 + 1,
          alpha: 0.7 + Math.random() * 0.3,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.y > this.height || p.life <= 0) this.particles.splice(i, 1);
    }

    // Check lose condition
    const maxAngle = (this.balanceRange / 2) * (Math.PI / 180);
    if (Math.abs(this.obj.angle) > maxAngle) {
      this.lost = true;
      this.running = false;
      this.onGameOver(Math.floor((1 - this.timeLeft / this.targetDuration) * 100));
    }
  }

  _draw() {
    const ctx = this.ctx;

    // Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, '#1a2744');
    bgGrad.addColorStop(1, '#0f1729');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Ground
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(0, this.height - 60, this.width, 60);
    ctx.fillStyle = '#4a5568';
    ctx.fillRect(0, this.height - 62, this.width, 3);

    // Sunlight flash overlay
    if (this.sunFlash.alpha > 0) {
      ctx.fillStyle = `rgba(255,220,100,${Math.abs(this.sunFlash.alpha)})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Particles (dandruff/hair)
    this.particles.forEach(p => {
      ctx.globalAlpha = p.alpha * (p.life / 100);
      if (p.type === 'dandruff') {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 10, p.y + p.vy * 5);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;

    const cx = this.width / 2 + this.shakeOffset.x;

    // Character body
    this._drawCharacter(cx, this.height - 60);

    // Oil effect indicator
    if (this.oilEffect.active) {
      ctx.fillStyle = 'rgba(100,200,100,0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, this.obj.y + 5, 25, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Balancing object
    this._drawObject(cx, this.obj.y - 10, this.obj.angle);

    // Balance meter (arc indicator)
    const maxAngle = (this.balanceRange / 2) * (Math.PI / 180);
    const pct = Math.abs(this.obj.angle) / maxAngle;
    const meterX = this.width - 30, meterY = this.height / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(meterX, meterY - 80);
    ctx.lineTo(meterX, meterY + 80);
    ctx.stroke();

    const meterColor = pct > 0.7 ? '#f43f5e' : pct > 0.4 ? '#f59e0b' : '#10b981';
    ctx.strokeStyle = meterColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    const fillH = (1 - pct) * 160;
    ctx.moveTo(meterX, meterY + 80);
    ctx.lineTo(meterX, meterY + 80 - fillH);
    ctx.stroke();

    // Mosquito
    if (this.mosquito.active) {
      this._drawMosquito(this.mosquito.x, this.mosquito.y);
    }

    // Tilt guide arrow
    if (Math.abs(this.obj.angle) > 0.05) {
      const dir = this.obj.angle > 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(dir > 0 ? '◀' : '▶', 30, this.height / 2);
    }
  }

  _drawCharacter(cx, floorY) {
    const ctx = this.ctx;
    const sway = this.charSway;

    // Legs
    ctx.strokeStyle = '#4a5568';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, floorY - 80);
    ctx.lineTo(cx - 18 + sway, floorY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, floorY - 80);
    ctx.lineTo(cx + 18 - sway, floorY);
    ctx.stroke();

    // Body
    ctx.fillStyle = '#4a5568';
    ctx.beginPath();
    ctx.roundRect(cx - 22, floorY - 200, 44, 120, 8);
    ctx.fill();

    // Arms
    ctx.strokeStyle = '#4a5568';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 22, floorY - 185);
    ctx.lineTo(cx - 45 - sway, floorY - 150);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 22, floorY - 185);
    ctx.lineTo(cx + 45 + sway, floorY - 150);
    ctx.stroke();

    // Neck
    ctx.fillStyle = '#fbd38d';
    ctx.fillRect(cx - 8, floorY - 215, 16, 18);

    // Head
    ctx.fillStyle = '#fbd38d';
    ctx.beginPath();
    ctx.arc(cx, floorY - 240, 35, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#1a202c';
    ctx.beginPath();
    ctx.arc(cx, floorY - 260, 28, Math.PI, 0);
    ctx.fill();
    // Hair strands
    ctx.strokeStyle = '#1a202c';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 8, floorY - 270);
      ctx.lineTo(cx + i * 8 + (Math.random() - 0.5) * 4, floorY - 285);
      ctx.stroke();
    }

    // Face
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(cx - 12, floorY - 242, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 12, floorY - 242, 4, 0, Math.PI * 2); ctx.fill();
    // Mouth (concentration)
    ctx.strokeStyle = '#744210';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, floorY - 228);
    ctx.lineTo(cx + 8, floorY - 228);
    ctx.stroke();

    // Head flat top (for object to sit on)
    this.obj.y = floorY - 275;
    this.obj.x = cx;
  }

  _drawObject(cx, y, angle) {
    const ctx = this.ctx;
    const cfg = this.config;

    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(angle);

    // Object stem (balanced item sits at angle)
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -80);
    ctx.stroke();

    // Draw different object per level
    if (cfg.name === 'Book') {
      ctx.fillStyle = '#e53e3e';
      ctx.fillRect(-25, -90, 50, 70);
      ctx.fillStyle = '#feb2b2';
      ctx.fillRect(-22, -87, 44, 6);
      ctx.fillStyle = '#fff';
      for (let i = 1; i < 5; i++) {
        ctx.fillRect(-20, -90 + i * 13, 40, 2);
      }
    } else if (cfg.name === 'Vase') {
      ctx.fillStyle = '#6b21a8';
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.bezierCurveTo(-25, -30, -25, -60, -15, -80);
      ctx.lineTo(15, -80);
      ctx.bezierCurveTo(25, -60, 25, -30, 12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.ellipse(0, -40, 8, 20, 0, 0, Math.PI * 2); ctx.fill();
    } else if (cfg.name === 'Pot') {
      ctx.fillStyle = '#c05621';
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(-25, -50);
      ctx.arc(0, -50, 25, Math.PI, 0);
      ctx.lineTo(20, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7b341e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-28, -52); ctx.lineTo(28, -52); ctx.stroke();
    } else {
      // Generic pyramid for levels 4-5
      ctx.fillStyle = '#d4a017';
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.lineTo(-30, 0);
      ctx.lineTo(30, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawMosquito(mx, my) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(mx, my);

    // Body
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.ellipse(0, 0, 5, 10, 0, 0, Math.PI * 2); ctx.fill();

    // Wings
    ctx.strokeStyle = 'rgba(150,220,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(-8, -3, 8, 4, -0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(8, -3, 8, 4, 0.3, 0, Math.PI * 2); ctx.stroke();

    // Stinger
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 18); ctx.stroke();

    ctx.restore();
  }
}
