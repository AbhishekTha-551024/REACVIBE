const express = require('express');
const { protect } = require('../middleware/auth');
const { 
  getUserStats, 
  updateSettings, 
  deleteAccount, 
  searchUsers 
} = require('../controllers/userController');

const router = express.Router();

// All routes are protected
router.use(protect);

// User management routes
router.get('/stats', getUserStats);
router.put('/settings', updateSettings);
router.delete('/account', deleteAccount);
router.get('/search', searchUsers);

module.exports = router;
