const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    liveKitToken: {
      type: String,
      required: true
    }
  }],
  status: {
    type: String,
    enum: ['waiting', 'active', 'ended'],
    default: 'waiting'
  },
  startedAt: {
    type: Date,
    default: null
  },
  endedAt: {
    type: Date,
    default: null
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  endReason: {
    type: String,
    enum: ['user_left', 'connection_lost', 'manual_end', 'timeout'],
    default: null
  }
}, {
  timestamps: true
});

// Method to start the room
roomSchema.methods.startRoom = function() {
  this.status = 'active';
  this.startedAt = new Date();
  return this.save();
};

// Method to end the room
roomSchema.methods.endRoom = function(reason = 'manual_end') {
  this.status = 'ended';
  this.endedAt = new Date();
  this.endReason = reason;
  
  if (this.startedAt) {
    this.duration = Math.floor((this.endedAt - this.startedAt) / 1000);
  }
  
  return this.save();
};

// Method to add participant
roomSchema.methods.addParticipant = function(userId, liveKitToken) {
  // Check if user already in room
  const existingParticipant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (!existingParticipant) {
    this.participants.push({
      user: userId,
      joinedAt: new Date(),
      liveKitToken: liveKitToken
    });
  }
  
  return this.save();
};

// Method to remove participant
roomSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  return this.save();
};

// Method to get other participant (for 1-on-1 rooms)
roomSchema.methods.getOtherParticipant = function(currentUserId) {
  return this.participants.find(
    p => p.user.toString() !== currentUserId.toString()
  );
};

// Check if room is full (max 2 participants for 1-on-1)
roomSchema.methods.isFull = function() {
  return this.participants.length >= 2;
};

// Static method to find active room for user
roomSchema.statics.findActiveRoomForUser = function(userId) {
  return this.findOne({
    'participants.user': userId,
    status: 'active'
  }).populate('participants.user', 'username avatar languageLevel');
};

// Static method to find waiting rooms
roomSchema.statics.findWaitingRoom = function() {
  return this.findOne({
    status: 'waiting',
    participants: { $size: 1 }
  }).populate('participants.user', 'username avatar languageLevel');
};

module.exports = mongoose.model('Room', roomSchema);
