require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDB } = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

// Init DB
initDB();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/user', require('./routes/user'));
app.use('/api/workouts', require('./routes/workouts'));
app.use('/api/boss', require('./routes/boss'));
app.use('/api/nutrition', require('./routes/nutrition'));
app.use('/api/quests', require('./routes/quests'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', message: '⚔ FitQuest API running!' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n⚔  FitQuest Backend running on http://0.0.0.0:${PORT}`);
  console.log(`📱 Make sure your phone is on the same WiFi network`);
  console.log(`🌐 Phone should connect to http://YOUR_PC_IP:${PORT}/api\n`);
});
