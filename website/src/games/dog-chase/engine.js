// Dog Chase — High-Speed Runner Game Engine
// Canvas-based infinite runner with parallax backgrounds, biker, and dog enemies

export class DogChaseEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 800;
    this.height = 500;
    this.difficulty = options.difficulty || 'medium';
    this.onScoreUpdate = options.onScoreUpdate || (() => {});
    this.onGameOver = options.onGameOver || (() => {});
    this.onLevelComplete = options.onLevelComplete || (() => {});

    // Game state
    this.running = false;
    this.gameOver = false;
    this.won = false;
    this.score = 0;
    this.distance = 0;
    this.level = options.level || 1;
    this.lives = 3;
    this.speed = 0;
    this.maxSpeed = 8;
    this.acceleration = 0.02;
    this.frameId = null;
    this.lastTime = 0;

    // Level config
    this.levels = [
      { targetDistance: 500, maxDogs: 1, envColor: '#4a5568', roadColor: '#2d3748', name: 'City Street' },
      { targetDistance: 800, maxDogs: 2, envColor: '#2c5f2d', roadColor: '#3d3d3d', name: 'Highway' },
      { targetDistance: 1100, maxDogs: 3, envColor: '#8b6914', roadColor: '#6b5b3a', name: 'Village Road' },
      { targetDistance: 1500, maxDogs: 4, envColor: '#1a365d', roadColor: '#2a4a7f', name: 'Night Run' },
      { targetDistance: 2000, maxDogs: 5, envColor: '#742a2a', roadColor: '#4a1a1a', name: 'Final Chase' },
    ];

    // Difficulty modifiers
    const diffMod = { easy: 0.7, medium: 1, hard: 1.4 };
    this.difficultyMod = diffMod[this.difficulty] || 1;

    // Biker
    this.biker = {
      x: 120,
      y: this.height - 130,
      width: 60,
      height: 80,
      vy: 0,
      jumping: false,
      lane: 1, // 0=top, 1=mid, 2=bottom
      invulnerable: 0,
    };
    this.lanes = [this.height - 190, this.height - 130, this.height - 70];

    // Dogs
    this.dogs = [];
    this.dogSpawnTimer = 0;

    // Parallax layers
    this.bgOffset = 0;
    this.roadOffset = 0;
    this.roadMarkings = [];
    for (let i = 0; i < 20; i++) {
      this.roadMarkings.push({ x: i * 80 });
    }

    // Particles
    this.particles = [];

    // Buildings/scenery
    this.buildings = [];
    for (let i = 0; i < 8; i++) {
      this.buildings.push({
        x: i * 180,
        height: 60 + Math.random() * 100,
        width: 40 + Math.random() * 50,
        color: `hsl(${Math.random() * 30 + 200}, 20%, ${20 + Math.random() * 15}%)`,
      });
    }

    // Input
    this.keys = {};
    this.touchStartY = null;

    this._bindInput();
    this._resize();
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const scale = Math.min(rect.width / this.width, rect.height / this.height, 1);
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.style.width = `${this.width * scale}px`;
    this.canvas.style.height = `${this.height * scale}px`;
  }

  _bindInput() {
    this._onKeyDown = (e) => {
      this.keys[e.key] = true;
      if (['ArrowUp', 'ArrowDown', ' ', 'w', 's'].includes(e.key)) {
        e.preventDefault();
        if (e.key === 'ArrowUp' || e.key === 'w') this._moveUp();
        if (e.key === 'ArrowDown' || e.key === 's') this._moveDown();
        if (e.key === ' ') this._jump();
      }
    };
    this._onKeyUp = (e) => { this.keys[e.key] = false; };

    this._onTouchStart = (e) => {
      const touch = e.touches[0];
      this.touchStartY = touch.clientY;
      // Tap anywhere to boost
      this.speed = Math.min(this.speed + 1.5, this.maxSpeed);
    };
    this._onTouchEnd = (e) => {
      if (this.touchStartY !== null) {
        const touch = e.changedTouches[0];
        const dy = this.touchStartY - touch.clientY;
        if (Math.abs(dy) > 30) {
          if (dy > 0) { this._jump(); this._moveUp(); }
          else this._moveDown();
        }
      }
      this.touchStartY = null;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.canvas.addEventListener('touchend', this._onTouchEnd, { passive: true });
    this.canvas.addEventListener('click', () => {
      this.speed = Math.min(this.speed + 1, this.maxSpeed);
    });
  }

  _moveUp() {
    if (this.biker.lane > 0) this.biker.lane--;
    this.biker.y = this.lanes[this.biker.lane];
  }
  _moveDown() {
    if (this.biker.lane < 2) this.biker.lane++;
    this.biker.y = this.lanes[this.biker.lane];
  }
  _jump() {
    if (!this.biker.jumping) {
      this.biker.jumping = true;
      this.biker.vy = -12;
      // Add dust particles
      for (let i = 0; i < 5; i++) {
        this.particles.push({
          x: this.biker.x,
          y: this.biker.y + this.biker.height,
          vx: -Math.random() * 3,
          vy: -Math.random() * 2,
          life: 20 + Math.random() * 10,
          color: 'rgba(200,200,200,0.6)',
          size: 3 + Math.random() * 4,
        });
      }
    }
  }

  getLevelConfig() {
    return this.levels[Math.min(this.level - 1, this.levels.length - 1)];
  }

  start() {
    this.running = true;
    this.gameOver = false;
    this.won = false;
    this.distance = 0;
    this.speed = 3;
    this.dogs = [];
    this.dogSpawnTimer = 0;
    this.biker.lane = 1;
    this.biker.y = this.lanes[1];
    this.biker.jumping = false;
    this.biker.vy = 0;
    this.biker.invulnerable = 0;
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  stop() {
    this.running = false;
    if (this.frameId) cancelAnimationFrame(this.frameId);
  }

  destroy() {
    this.stop();
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('touchstart', this._onTouchStart);
    this.canvas.removeEventListener('touchend', this._onTouchEnd);
  }

  _loop(timestamp) {
    if (!this.running) return;
    const dt = Math.min((timestamp - this.lastTime) / 16.67, 3); // normalize to ~60fps
    this.lastTime = timestamp;

    this._update(dt);
    this._draw();
    this.frameId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    const config = this.getLevelConfig();

    // Speed management
    if (this.keys['ArrowRight'] || this.keys['d']) {
      this.speed = Math.min(this.speed + 0.08 * dt, this.maxSpeed);
    }
    this.speed = Math.max(this.speed - 0.01 * dt, 2);

    // Distance
    this.distance += this.speed * 0.1 * dt;
    this.score = Math.floor(this.distance * 10);
    this.onScoreUpdate(this.score, this.distance, config.targetDistance, this.lives, this.level);

    // Check level complete
    if (this.distance >= config.targetDistance) {
      this.won = true;
      this.running = false;
      this.onLevelComplete(this.level, this.score);
      return;
    }

    // Jump physics
    if (this.biker.jumping) {
      this.biker.vy += 0.6 * dt; // gravity
      this.biker.y += this.biker.vy * dt;
      if (this.biker.y >= this.lanes[this.biker.lane]) {
        this.biker.y = this.lanes[this.biker.lane];
        this.biker.jumping = false;
        this.biker.vy = 0;
      }
    }

    // Invulnerability timer
    if (this.biker.invulnerable > 0) this.biker.invulnerable -= dt;

    // Spawn dogs
    this.dogSpawnTimer -= dt;
    if (this.dogSpawnTimer <= 0 && this.dogs.length < config.maxDogs) {
      const lane = Math.floor(Math.random() * 3);
      this.dogs.push({
        x: this.width + 50,
        y: this.lanes[lane],
        width: 50,
        height: 40,
        lane,
        speed: (2 + Math.random() * 2) * this.difficultyMod,
        animFrame: 0,
        animTimer: 0,
      });
      this.dogSpawnTimer = 60 / this.difficultyMod + Math.random() * 40;
    }

    // Update dogs
    for (let i = this.dogs.length - 1; i >= 0; i--) {
      const dog = this.dogs[i];
      dog.x -= (this.speed + dog.speed) * dt;
      dog.animTimer += dt;
      if (dog.animTimer > 8) { dog.animFrame = (dog.animFrame + 1) % 4; dog.animTimer = 0; }

      // Remove off-screen
      if (dog.x < -60) { this.dogs.splice(i, 1); continue; }

      // Collision
      if (this.biker.invulnerable <= 0 && !this.biker.jumping &&
          this.biker.lane === dog.lane &&
          Math.abs(this.biker.x - dog.x) < 40 &&
          Math.abs(this.biker.y - dog.y) < 30) {
        this.lives--;
        this.biker.invulnerable = 60;
        this._spawnHitParticles();
        if (this.lives <= 0) {
          this.gameOver = true;
          this.running = false;
          this.onGameOver(this.score, this.level);
          return;
        }
      }
    }

    // Background scroll
    this.bgOffset = (this.bgOffset + this.speed * 0.3 * dt) % 180;
    this.roadOffset = (this.roadOffset + this.speed * dt) % 80;

    // Road markings
    this.roadMarkings.forEach(m => {
      m.x -= this.speed * dt;
      if (m.x < -40) m.x += 20 * 80;
    });

    // Buildings scroll
    this.buildings.forEach(b => {
      b.x -= this.speed * 0.4 * dt;
      if (b.x < -100) b.x += 8 * 180;
    });

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  _spawnHitParticles() {
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: this.biker.x + 30,
        y: this.biker.y + 40,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 15 + Math.random() * 15,
        color: `hsl(${Math.random() * 60}, 100%, 60%)`,
        size: 3 + Math.random() * 5,
      });
    }
  }

  _draw() {
    const ctx = this.ctx;
    const config = this.getLevelConfig();

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height * 0.6);
    skyGrad.addColorStop(0, config.envColor);
    skyGrad.addColorStop(1, this._lighten(config.envColor, 20));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height * 0.6);

    // Buildings
    this.buildings.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, this.height * 0.6 - b.height, b.width, b.height);
      // Windows
      ctx.fillStyle = 'rgba(255,255,100,0.3)';
      for (let wy = 10; wy < b.height - 10; wy += 20) {
        for (let wx = 8; wx < b.width - 8; wx += 16) {
          ctx.fillRect(b.x + wx, this.height * 0.6 - b.height + wy, 8, 10);
        }
      }
    });

    // Road
    ctx.fillStyle = config.roadColor;
    ctx.fillRect(0, this.height * 0.6, this.width, this.height * 0.4);

    // Lane dividers
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.setLineDash([20, 20]);
    ctx.lineWidth = 2;
    for (let l = 1; l < 3; l++) {
      const ly = this.height * 0.6 + l * (this.height * 0.4 / 3);
      ctx.beginPath();
      ctx.moveTo(-this.roadOffset, ly);
      for (let x = -this.roadOffset; x < this.width + 40; x += 40) {
        ctx.lineTo(x, ly);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Road edges
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, this.height * 0.6, this.width, 3);
    ctx.fillRect(0, this.height - 5, this.width, 5);

    // Particles (behind biker)
    this.particles.forEach(p => {
      ctx.globalAlpha = p.life / 30;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Biker
    const blink = this.biker.invulnerable > 0 && Math.floor(this.biker.invulnerable) % 4 < 2;
    if (!blink) {
      this._drawBiker(this.biker.x, this.biker.y);
    }

    // Dogs
    this.dogs.forEach(dog => {
      this._drawDog(dog.x, dog.y, dog.animFrame);
    });

    // Speed lines when fast
    if (this.speed > 5) {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const sy = Math.random() * this.height;
        ctx.beginPath();
        ctx.moveTo(this.width, sy);
        ctx.lineTo(this.width - 30 - Math.random() * 50, sy);
        ctx.stroke();
      }
    }
  }

  _drawBiker(x, y) {
    const ctx = this.ctx;
    // Wheel
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(x + 15, y + 70, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 50, y + 70, 14, 0, Math.PI * 2); ctx.fill();
    // Spokes
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
      ctx.beginPath();
      ctx.moveTo(x + 15, y + 70);
      ctx.lineTo(x + 15 + Math.cos(a + this.distance) * 12, y + 70 + Math.sin(a + this.distance) * 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 50, y + 70);
      ctx.lineTo(x + 50 + Math.cos(a + this.distance) * 12, y + 70 + Math.sin(a + this.distance) * 12);
      ctx.stroke();
    }
    // Body frame
    ctx.strokeStyle = '#e53e3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 15, y + 70);
    ctx.lineTo(x + 30, y + 45);
    ctx.lineTo(x + 50, y + 70);
    ctx.moveTo(x + 30, y + 45);
    ctx.lineTo(x + 45, y + 40);
    ctx.stroke();
    // Rider
    ctx.fillStyle = '#4299e1';
    ctx.fillRect(x + 22, y + 15, 16, 25); // body
    ctx.fillStyle = '#fbd38d';
    ctx.beginPath(); ctx.arc(x + 30, y + 10, 10, 0, Math.PI * 2); ctx.fill(); // head
    // Helmet
    ctx.fillStyle = '#e53e3e';
    ctx.beginPath(); ctx.arc(x + 30, y + 7, 11, Math.PI, Math.PI * 2); ctx.fill();
    // Arms (reaching handlebars)
    ctx.strokeStyle = '#fbd38d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 35, y + 22);
    ctx.lineTo(x + 45, y + 38);
    ctx.stroke();
  }

  _drawDog(x, y, frame) {
    const ctx = this.ctx;
    const bounce = Math.sin(frame * Math.PI / 2) * 3;
    // Body
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.ellipse(x + 25, y + 55 + bounce, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#A0522D';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 48 + bounce, 12, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.fillStyle = '#654321';
    ctx.beginPath(); ctx.ellipse(x, y + 40 + bounce, 5, 8, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 10, y + 40 + bounce, 5, 8, 0.3, 0, Math.PI * 2); ctx.fill();
    // Eyes - angry
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + 3, y + 46 + bounce, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(x + 2, y + 46 + bounce, 1.5, 0, Math.PI * 2); ctx.fill();
    // Mouth
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 53 + bounce);
    ctx.lineTo(x + 8, y + 55 + bounce);
    ctx.stroke();
    // Legs (animated)
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 3;
    const legAnim = Math.sin(frame * Math.PI / 2) * 5;
    ctx.beginPath(); ctx.moveTo(x + 12, y + 65 + bounce); ctx.lineTo(x + 12 - legAnim, y + 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 20, y + 65 + bounce); ctx.lineTo(x + 20 + legAnim, y + 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 32, y + 65 + bounce); ctx.lineTo(x + 32 - legAnim, y + 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 40, y + 65 + bounce); ctx.lineTo(x + 40 + legAnim, y + 78); ctx.stroke();
    // Tail
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 47, y + 50 + bounce);
    ctx.quadraticCurveTo(x + 55, y + 40 + bounce + Math.sin(this.distance * 0.3) * 5, x + 52, y + 35 + bounce);
    ctx.stroke();
  }

  _lighten(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + percent);
    const g = Math.min(255, ((num >> 8) & 255) + percent);
    const b = Math.min(255, (num & 255) + percent);
    return `rgb(${r},${g},${b})`;
  }
}
