const express = require('express');
const { protect } = require('../middleware/auth');
const { register, login, getProfile, updateProfile } = require('../controllers/authController');

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);

module.exports = router;
