const { RoomServiceClient, RoomGrant, VideoGrant } = require('livekit-server-sdk');

class LiveKitService {
  constructor() {
    this.host = process.env.LIVEKIT_HOST;
    this.apiKey = process.env.LIVEKIT_API_KEY;
    this.apiSecret = process.env.LIVEKIT_API_SECRET;
    
    if (!this.host || !this.apiKey || !this.apiSecret) {
      console.warn('⚠️ LiveKit credentials not configured. Audio features will not work.');
    }
  }

  // Create a new room
  async createRoom(roomName) {
    try {
      const client = new RoomServiceClient(this.host, this.apiKey, this.apiSecret);
      const room = await client.createRoom({
        name: roomName,
        emptyTimeout: 300, // 5 minutes
        maxParticipants: 2,
        enabledCodecs: [
          { mimeType: 'audio/opus', clockRate: 48000 },
          { mimeType: 'video/VP8', clockRate: 90000 }
        ]
      });
      
      console.log(`✅ LiveKit room created: ${roomName}`);
      return room;
    } catch (error) {
      console.error('❌ Error creating LiveKit room:', error);
      throw error;
    }
  }

  // Generate access token for participant
  generateToken(roomName, participantName, userId) {
    try {
      const { AccessToken } = require('livekit-server-sdk');
      
      const at = new AccessToken(this.apiKey, this.apiSecret, {
        identity: participantName,
        name: participantName,
        metadata: JSON.stringify({ userId })
      });

      // Add grants for room access
      at.addGrant(new RoomGrant({
        roomJoin: true,
        room: roomName,
        canPublish: true,
        canSubscribe: true,
        roomAdmin: false
      }));

      // Add video grant for audio
      at.addGrant(new VideoGrant({
        room: roomName,
        roomJoin: true,
        canPublish: true,
        canSubscribe: true
      }));

      const token = at.toJwt();
      console.log(`🔑 Generated LiveKit token for ${participantName} in room ${roomName}`);
      
      return token;
    } catch (error) {
      console.error('❌ Error generating LiveKit token:', error);
      throw error;
    }
  }

  // Delete a room
  async deleteRoom(roomName) {
    try {
      const client = new RoomServiceClient(this.host, this.apiKey, this.apiSecret);
      await client.deleteRoom(roomName);
      console.log(`🗑️ LiveKit room deleted: ${roomName}`);
    } catch (error) {
      console.error('❌ Error deleting LiveKit room:', error);
      // Don't throw error here as room might already be deleted
    }
  }

  // List participants in a room
  async listParticipants(roomName) {
    try {
      const client = new RoomServiceClient(this.host, this.apiKey, this.apiSecret);
      const participants = await client.listParticipants(roomName);
      return participants;
    } catch (error) {
      console.error('❌ Error listing participants:', error);
      return [];
    }
  }

  // Remove participant from room
  async removeParticipant(roomName, participantIdentity) {
    try {
      const client = new RoomServiceClient(this.host, this.apiKey, this.apiSecret);
      await client.removeParticipant(roomName, participantIdentity);
      console.log(`👤 Removed participant ${participantIdentity} from room ${roomName}`);
    } catch (error) {
      console.error('❌ Error removing participant:', error);
    }
  }

  // Check if LiveKit is configured
  isConfigured() {
    return !!(this.host && this.apiKey && this.apiSecret);
  }
}

module.exports = new LiveKitService();
