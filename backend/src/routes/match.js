const express = require('express');
const { protect } = require('../middleware/auth');
const { 
  joinMatchmaking, 
  leaveMatchmaking, 
  getMatchStatus, 
  endConversation 
} = require('../controllers/matchController');

const router = express.Router();

// All routes are protected
router.use(protect);

// Matchmaking routes
router.post('/join', joinMatchmaking);
router.post('/leave', leaveMatchmaking);
router.get('/status', getMatchStatus);
router.post('/end', endConversation);

module.exports = router;
