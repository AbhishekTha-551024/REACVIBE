const User = require('../models/User');
const Room = require('../models/Room');
const livekitService = require('../services/livekitService');
const { v4: uuidv4 } = require('uuid');

// Join matchmaking queue
const joinMatchmaking = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Check if LiveKit is configured
    if (!livekitService.isConfigured()) {
      return res.status(503).json({ 
        error: 'Audio service is not available. Please contact support.' 
      });
    }

    // Check if user is already in a room
    const existingRoom = await Room.findActiveRoomForUser(userId);
    if (existingRoom) {
      return res.status(400).json({ 
        error: 'You are already in an active conversation' 
      });
    }

    // Check if user is already searching
    const user = await User.findById(userId);
    if (user.isSearching) {
      return res.status(400).json({ 
        error: 'You are already searching for a partner' 
      });
    }

    // Look for waiting room (another user waiting)
    let room = await Room.findWaitingRoom();

    if (room) {
      // Found a waiting room - join it
      const roomId = room.roomId;
      const participantName = `user_${userId.toString().slice(-8)}`;
      
      // Generate LiveKit token
      const liveKitToken = livekitService.generateToken(roomId, participantName, userId.toString());
      
      // Add current user to room
      await room.addParticipant(userId, liveKitToken);
      
      // Start the room
      await room.startRoom();
      
      // Update both users' status
      await Promise.all([
        User.findByIdAndUpdate(userId, { 
          isSearching: false, 
          currentRoomId: roomId 
        }),
        User.findByIdAndUpdate(room.participants[0].user, { 
          isSearching: false, 
          currentRoomId: roomId 
        })
      ]);

      // Get other participant info
      const otherParticipant = room.getOtherParticipant(userId);
      const otherUser = otherParticipant ? await User.findById(otherParticipant.user) : null;

      res.json({
        message: 'Partner found! Starting conversation...',
        roomId,
        liveKitToken,
        partner: otherUser ? {
          id: otherUser._id,
          username: otherUser.username,
          avatar: otherUser.avatar,
          languageLevel: otherUser.languageLevel
        } : null,
        isInitiator: false
      });

    } else {
      // No waiting room - create a new one
      const roomId = `room_${uuidv4()}`;
      const participantName = `user_${userId.toString().slice(-8)}`;
      
      // Generate LiveKit token
      const liveKitToken = livekitService.generateToken(roomId, participantName, userId.toString());
      
      // Create new room
      room = new Room({
        roomId,
        status: 'waiting'
      });
      
      await room.addParticipant(userId, liveKitToken);
      
      // Create LiveKit room
      try {
        await livekitService.createRoom(roomId);
      } catch (error) {
        console.error('Failed to create LiveKit room:', error);
        return res.status(503).json({ 
          error: 'Failed to create audio room. Please try again.' 
        });
      }
      
      // Update user status
      await User.findByIdAndUpdate(userId, { 
        isSearching: true, 
        currentRoomId: roomId 
      });

      res.json({
        message: 'Searching for a conversation partner...',
        roomId,
        liveKitToken,
        partner: null,
        isInitiator: true,
        isSearching: true
      });
    }

  } catch (error) {
    console.error('Matchmaking error:', error);
    res.status(500).json({ error: 'Matchmaking failed. Please try again.' });
  }
};

// Leave matchmaking queue
const leaveMatchmaking = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user.isSearching && !user.currentRoomId) {
      return res.status(400).json({ 
        error: 'You are not currently searching or in a conversation' 
      });
    }

    if (user.currentRoomId) {
      // User is in a room - end the conversation
      const room = await Room.findOne({ roomId: user.currentRoomId });
      
      if (room) {
        // Remove user from room
        await room.removeParticipant(userId);
        
        // If room was active, end it
        if (room.status === 'active') {
          await room.endRoom('user_left');
          
          // Update the other participant
          const otherParticipant = room.getOtherParticipant(userId);
          if (otherParticipant) {
            await User.findByIdAndUpdate(otherParticipant.user, {
              isSearching: false,
              currentRoomId: null
            });
          }
        }
        
        // Delete room if empty
        if (room.participants.length === 0) {
          await livekitService.deleteRoom(room.roomId);
          await Room.deleteOne({ _id: room._id });
        }
      }
    }

    // Update user status
    await User.findByIdAndUpdate(userId, { 
      isSearching: false, 
      currentRoomId: null 
    });

    res.json({ message: 'Left matchmaking queue successfully' });

  } catch (error) {
    console.error('Leave matchmaking error:', error);
    res.status(500).json({ error: 'Failed to leave matchmaking' });
  }
};

// Get current matchmaking status
const getMatchStatus = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user.currentRoomId) {
      return res.json({
        isSearching: false,
        inConversation: false,
        partner: null
      });
    }

    const room = await Room.findOne({ roomId: user.currentRoomId })
      .populate('participants.user', 'username avatar languageLevel');

    if (!room) {
      // Room doesn't exist, clean up user state
      await User.findByIdAndUpdate(userId, { 
        isSearching: false, 
        currentRoomId: null 
      });
      
      return res.json({
        isSearching: false,
        inConversation: false,
        partner: null
      });
    }

    const otherParticipant = room.getOtherParticipant(userId);
    const partner = otherParticipant ? otherParticipant.user : null;

    res.json({
      isSearching: user.isSearching,
      inConversation: room.status === 'active',
      roomStatus: room.status,
      partner: partner ? {
        id: partner._id,
        username: partner.username,
        avatar: partner.avatar,
        languageLevel: partner.languageLevel
      } : null,
      roomId: room.roomId,
      duration: room.duration
    });

  } catch (error) {
    console.error('Get match status error:', error);
    res.status(500).json({ error: 'Failed to get match status' });
  }
};

// End current conversation
const endConversation = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user.currentRoomId) {
      return res.status(400).json({ 
        error: 'You are not currently in a conversation' 
      });
    }

    const room = await Room.findOne({ roomId: user.currentRoomId });
    
    if (room) {
      // Update call stats for both participants
      if (room.status === 'active' && room.startedAt) {
        const callDuration = Math.floor((new Date() - room.startedAt) / 1000);
        
        await Promise.all([
          User.findByIdAndUpdate(userId, {
            $inc: { 
              totalCalls: 1, 
              totalCallDuration: callDuration 
            }
          }),
          ...(room.participants.map(p => 
            User.findByIdAndUpdate(p.user, {
              $inc: { 
                totalCalls: 1, 
                totalCallDuration: callDuration 
              }
            })
          ))
        ]);
      }
      
      // End the room
      await room.endRoom('manual_end');
      
      // Update all participants
      await Promise.all(
        room.participants.map(p => 
          User.findByIdAndUpdate(p.user, {
            isSearching: false,
            currentRoomId: null
          })
        )
      );
      
      // Delete LiveKit room
      await livekitService.deleteRoom(room.roomId);
      
      // Delete room record
      await Room.deleteOne({ _id: room._id });
    }

    res.json({ 
      message: 'Conversation ended successfully',
      stats: (await User.findById(userId)).getStats()
    });

  } catch (error) {
    console.error('End conversation error:', error);
    res.status(500).json({ error: 'Failed to end conversation' });
  }
};

module.exports = {
  joinMatchmaking,
  leaveMatchmaking,
  getMatchStatus,
  endConversation
};
