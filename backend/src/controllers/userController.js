const User = require('../models/User');

// Get user statistics
const getUserStats = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const stats = user.getStats();
    
    res.json({
      stats,
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        languageLevel: user.languageLevel,
        totalCalls: user.totalCalls,
        lastActive: user.lastActive,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Failed to get user statistics' });
  }
};

// Update user settings
const updateSettings = async (req, res) => {
  try {
    const { languageLevel, notifications } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update language level
    if (languageLevel && ['beginner', 'intermediate', 'expert'].includes(languageLevel)) {
      user.languageLevel = languageLevel;
    }

    // Note: notifications would be implemented in a real app
    // For now, we'll just acknowledge the setting

    await user.save();

    res.json({
      message: 'Settings updated successfully',
      settings: {
        languageLevel: user.languageLevel,
        notifications: notifications || true
      }
    });

  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
};

// Delete user account
const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete account' });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Check if user is in active conversation
    if (user.currentRoomId) {
      return res.status(400).json({ 
        error: 'Cannot delete account while in an active conversation' 
      });
    }

    // Soft delete (deactivate account)
    user.isActive = false;
    user.isSearching = false;
    await user.save();

    res.json({ 
      message: 'Account deactivated successfully. You can reactivate by logging in.' 
    });

  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
};

// Search users (for future features like adding friends)
const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || query.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    const users = await User.find({
      $and: [
        { isActive: true },
        { _id: { $ne: req.user._id } },
        {
          $or: [
            { username: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    }).select('username avatar languageLevel totalCalls');

    res.json({
      users: users.map(user => ({
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        languageLevel: user.languageLevel,
        totalCalls: user.totalCalls
      }))
    });

  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
};

module.exports = {
  getUserStats,
  updateSettings,
  deleteAccount,
  searchUsers
};
