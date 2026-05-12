require('dotenv').config();
const request = require('supertest');
const app = require('./server'); // This sets up a fresh DB instance and runs schema

let token = '';
let userId = '';

async function runTests() {
  console.log('\\n🧪 Running Backend API Tests...');

  // 1. Auth Registration
  let res = await request(app).post('/api/auth/register')
    .send({ username: 'testuser', email: 'test@example.com', password: 'password123' });
  
  if (res.status === 201 && res.body.token) {
    console.log('✅ POST /auth/register passed');
    token = res.body.token;
    userId = res.body.user.id;
  } else {
    console.error('❌ POST /auth/register failed:', res.body);
  }

  // 2. Auth Login
  res = await request(app).post('/api/auth/login')
    .send({ email: 'test@example.com', password: 'password123' });
  if (res.status === 200 && res.body.token) {
    console.log('✅ POST /auth/login passed');
  } else {
    console.error('❌ POST /auth/login failed:', res.body);
  }

  // 3. User Profile
  res = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`);
  if (res.status === 200 && res.body.username === 'testuser') {
    console.log('✅ GET /users/me passed');
  } else {
    console.error('❌ GET /users/me failed:', res.body);
  }

  // 4. Submit Score
  res = await request(app).post('/api/scores').set('Authorization', `Bearer ${token}`)
    .send({ game_id: 'dog-chase', score: 1000, level: 3, completion_time: 45.2 });
  if (res.status === 201) {
    console.log('✅ POST /scores passed');
  } else {
    console.error('❌ POST /scores failed:', res.body);
  }

  // 5. Get Leaderboard
  res = await request(app).get('/api/leaderboard/dog-chase');
  if (res.status === 200 && Array.isArray(res.body)) {
    console.log('✅ GET /leaderboard/:gameId passed');
  } else {
    console.error('❌ GET /leaderboard/:gameId failed:', res.body);
  }

  // 6. Settings
  res = await request(app).put('/api/settings').set('Authorization', `Bearer ${token}`)
    .send({ sound: false, difficulty: 'hard' });
  if (res.status === 200 && res.body.difficulty === 'hard') {
    console.log('✅ PUT /settings passed');
  } else {
    console.error('❌ PUT /settings failed:', res.body);
  }

  console.log('🧪 Tests complete.\\n');
  process.exit(0);
}

runTests();
