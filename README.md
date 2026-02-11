# OpenTalk Clone - Social Audio App

A Full-Stack Social Audio App that connects random people for voice conversations.

## 🏗️ Architecture & Tech Stack

- **Backend**: Node.js, Express, MongoDB (Mongoose)
- **Frontend**: React Native CLI (TypeScript)
- **Real-Time Audio**: LiveKit (WebRTC-based)
- **Authentication**: Custom JWT-based
- **Database**: MongoDB Atlas

## 📁 Project Structure

```
OpenTalk-Project/
├── backend/
│   ├── src/
│   │   ├── controllers/   # Auth, Matching, User logic
│   │   ├── models/        # MongoDB Schemas (User, Room)
│   │   ├── routes/        # API Endpoints
│   │   ├── middleware/    # JWT Verify, Error handler
│   │   └── services/      # LiveKit SDK logic
│   └── .env               # DB_URI, JWT_SECRET, LIVEKIT_KEYS
├── frontend/
│   ├── android/           # Native Android folder
│   ├── ios/               # Native iOS folder
│   ├── src/
│   │   ├── api/           # Axios instance
│   │   ├── components/    # Buttons, Inputs, Call UI
│   │   ├── context/       # Auth & Call State
│   │   ├── navigation/    # Stack & Auth Navigation
│   │   └── screens/       # Login, Home, CallScreen
│   └── index.js           # Entry point
```

## 🚀 Quick Start

1. **Install dependencies**:
   ```bash
   npm run setup
   ```

2. **Environment Setup**:
   - Create `backend/.env` with your MongoDB URI and JWT secrets
   - Set up LiveKit server credentials

3. **Run development servers**:
   ```bash
   npm run dev
   ```

## 📱 Features

- ✅ Custom JWT Authentication
- ✅ Random Matchmaking Engine
- ✅ Real-time Audio Calls (WebRTC)
- ✅ User Profiles & Avatars
- ✅ Call Controls (Mute/Unmute, Speaker)
- ✅ Auto-reconnect & Error Handling

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev
```

### Frontend Development
```bash
cd frontend
npx react-native start
# For Android
npx react-native run-android
# For iOS
npx react-native run-ios
```

## 📝 Implementation Phases

1. **Phase 1**: Foundation & Project Setup
2. **Phase 2**: User System & Database
3. **Phase 3**: Matchmaking Logic
4. **Phase 4**: Audio Implementation
5. **Phase 5**: Polish & UX

## 🛠️ Dependencies

### Backend
- express
- mongoose
- bcryptjs
- jsonwebtoken
- cors
- dotenv
- livekit-server-sdk

### Frontend
- react-native
- @react-navigation/native
- react-native-livekit
- react-native-encrypted-storage
- axios
- react-native-vector-icons
