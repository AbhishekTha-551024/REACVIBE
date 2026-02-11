# OpenTalk Deployment Guide

This guide covers how to deploy the OpenTalk social audio application to production.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Native  │    │   Node.js API   │    │   MongoDB       │
│   Frontend      │◄──►│   Backend       │◄──►│   Database      │
│   (Mobile App)  │    │   (REST API)    │    │   (Atlas)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   LiveKit       │
                       │   Audio/Video   │
                       │   Server        │
                       └─────────────────┘
```

## 🚀 Backend Deployment

### Option 1: Heroku (Recommended for Testing)

1. **Prepare for Deployment**
   ```bash
   cd backend
   npm install --production
   ```

2. **Create Heroku App**
   ```bash
   heroku create opentalk-backend
   ```

3. **Set Environment Variables**
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/opentalk
   heroku config:set JWT_SECRET=your-super-secure-jwt-secret
   heroku config:set LIVEKIT_HOST=wss://your-livekit-host.com
   heroku config:set LIVEKIT_API_KEY=your-livekit-api-key
   heroku config:set LIVEKIT_API_SECRET=your-livekit-api-secret
   ```

4. **Deploy**
   ```bash
   git add .
   git commit -m "Deploy to Heroku"
   git push heroku main
   ```

### Option 2: AWS EC2

1. **Launch EC2 Instance**
   - Ubuntu 20.04 LTS
   - t3.medium or higher
   - Open ports: 80, 443, 5000

2. **Setup Server**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Install PM2
   sudo npm install -g pm2
   
   # Clone repository
   git clone <your-repo-url>
   cd opentalk-project/backend
   
   # Install dependencies
   npm install --production
   ```

3. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with production values
   ```

4. **Start with PM2**
   ```bash
   pm2 start src/index.js --name "opentalk-backend"
   pm2 startup
   pm2 save
   ```

5. **Setup Nginx (Optional)**
   ```bash
   sudo apt install nginx
   # Configure nginx to reverse proxy to port 5000
   ```

### Option 3: Docker

1. **Create Dockerfile**
   ```dockerfile
   FROM node:18-alpine
   
   WORKDIR /app
   
   COPY package*.json ./
   RUN npm install --production
   
   COPY . .
   
   EXPOSE 5000
   
   CMD ["node", "src/index.js"]
   ```

2. **Build and Run**
   ```bash
   docker build -t opentalk-backend .
   docker run -d -p 5000:5000 --env-file .env opentalk-backend
   ```

## 🎥 LiveKit Deployment

### Option 1: LiveKit Cloud (Easiest)

1. **Sign up** at [cloud.livekit.io](https://cloud.livekit.io)
2. **Create a new project**
3. **Get your API keys** and update environment variables
4. **Update frontend** with the LiveKit URL

### Option 2: Self-Hosted

1. **Requirements**
   - Docker installed
   - Ports 7880, 7881, 443, 3478 open

2. **Deploy LiveKit**
   ```bash
   docker run --rm -p 7880:7880 -p 7881:7881 -p 3478:3478/udp \
     -v $PWD/livekit.yaml:/livekit.yaml \
     livekit/livekit-server --config /livekit.yaml
   ```

3. **Configuration (livekit.yaml)**
   ```yaml
   port: 7880
   prometheus_port: 6789
   rtc:
     udp_port: 7881
     tcp_port: 7881
   redis:
     address: localhost:6379
   keys:
     API_KEY: your-api-key
     API_SECRET: your-api-secret
   ```

## 📱 Frontend Deployment

### Android (Google Play Store)

1. **Prepare for Release**
   ```bash
   cd frontend/OpenTalkFrontend
   
   # Generate signing key
   keytool -genkeypair -v -storetype PKCS12 -keystore opentalk-release-key.keystore \
     -alias opentalk -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Configure gradle.properties**
   ```properties
   MYAPP_RELEASE_STORE_FILE=opentalk-release-key.keystore
   MYAPP_RELEASE_KEY_ALIAS=opentalk
   MYAPP_RELEASE_STORE_PASSWORD=your-password
   MYAPP_RELEASE_KEY_PASSWORD=your-password
   ```

3. **Update API URL**
   ```typescript
   // src/api/axios.ts
   const API_BASE_URL = 'https://your-backend-url.com/api';
   ```

4. **Build APK**
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

5. **Upload to Google Play Console**
   - Create account at [play.google.com](https://play.google.com)
   - Upload APK
   - Complete store listing
   - Submit for review

### iOS (App Store)

1. **Prepare for Release**
   ```bash
   cd frontend/OpenTalkFrontend
   
   # Install CocoaPods dependencies
   cd ios && pod install && cd ..
   ```

2. **Configure Xcode**
   - Open `ios/OpenTalkFrontend.xcworkspace`
   - Update bundle identifier
   - Configure signing certificates
   - Update API URL in production build

3. **Build Archive**
   - Product → Archive
   - Upload to App Store Connect

4. **Submit for Review**
   - Complete app information in App Store Connect
   - Submit for review

## 🗄️ Database Setup

### MongoDB Atlas (Recommended)

1. **Create Cluster**
   - Go to [cloud.mongodb.com](https://cloud.mongodb.com)
   - Create free tier cluster
   - Choose region closest to your users

2. **Configure Network Access**
   - Add IP address: `0.0.0.0/0` (for cloud deployment)
   - Or specific server IPs

3. **Create Database User**
   - Username: `opentalk`
   - Strong password
   - Permissions: Read/Write on `opentalk` database

4. **Get Connection String**
   ```
   mongodb+srv://opentalk:PASSWORD@cluster.mongodb.net/opentalk
   ```

### Self-Hosted MongoDB

1. **Install MongoDB**
   ```bash
   # Ubuntu/Debian
   sudo apt install -y mongodb
   
   # Start service
   sudo systemctl start mongodb
   sudo systemctl enable mongodb
   ```

2. **Configure Security**
   ```bash
   # Create admin user
   mongo
   use admin
   db.createUser({
     user: "admin",
     pwd: "secure-password",
     roles: ["userAdminAnyDatabase", "dbAdminAnyDatabase"]
   })
   ```

## 🔒 Security Considerations

### Backend Security

1. **Environment Variables**
   - Never commit `.env` files
   - Use strong, unique secrets
   - Rotate keys regularly

2. **API Security**
   - Enable CORS for specific domains only
   - Implement rate limiting
   - Use HTTPS in production

3. **Database Security**
   - Use database authentication
   - Enable network encryption
   - Regular backups

### Frontend Security

1. **API Keys**
   - Don't expose LiveKit API secret in client
   - Use backend to generate tokens

2. **Local Storage**
   - Use encrypted storage for sensitive data
   - Clear sensitive data on logout

## 📊 Monitoring & Logging

### Backend Monitoring

1. **Application Monitoring**
   ```bash
   # PM2 Monitoring
   pm2 monit
   
   # Logs
   pm2 logs opentalk-backend
   ```

2. **Error Tracking**
   - Consider Sentry or Bugsnag
   - Implement structured logging

3. **Performance Monitoring**
   - Use APM tools (New Relic, DataDog)
   - Monitor API response times

### LiveKit Monitoring

1. **Room Statistics**
   - Monitor active rooms
   - Track participant counts
   - Monitor audio quality metrics

2. **Server Health**
   - CPU and memory usage
   - Network bandwidth
   - Error rates

## 🚀 CI/CD Pipeline

### GitHub Actions Example

```yaml
name: Deploy Backend

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
        
    - name: Install dependencies
      run: npm install --production
      
    - name: Deploy to Heroku
      uses: akhileshns/heroku-deploy@v3.12.12
      with:
        heroku_api_key: ${{secrets.HEROKU_API_KEY}}
        heroku_app_name: 'opentalk-backend'
        heroku_email: 'your-email@example.com'
```

## 🔄 Scaling Considerations

### Backend Scaling

1. **Horizontal Scaling**
   - Load balancer (Nginx, AWS ALB)
   - Multiple app instances
   - Session management (Redis)

2. **Database Scaling**
   - Read replicas
   - Sharding (for large datasets)
   - Caching layer (Redis)

### LiveKit Scaling

1. **Multi-Region Deployment**
   - Deploy LiveKit in multiple regions
   - Use CDN for static assets
   - Geographic routing

2. **Resource Management**
   - Monitor CPU/memory usage
   - Auto-scaling based on load
   - Resource limits per room

## 📱 App Store Optimization

### Metadata

1. **App Title**: "OpenTalk - Random Voice Chat"
2. **Description**: Clear value proposition
3. **Keywords**: voice chat, random, social, audio
4. **Screenshots**: Show key features
5. **Icon**: Professional and memorable

### Launch Strategy

1. **Beta Testing**
   - TestFlight for iOS
   - Internal testing for Android
   - Collect feedback

2. **Marketing**
   - Social media presence
   - App store optimization
   - Launch promotions

## 🆘 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check backend CORS configuration
   - Verify frontend API URL

2. **Audio Issues**
   - Check LiveKit server status
   - Verify network connectivity
   - Check device permissions

3. **Authentication Problems**
   - Verify JWT configuration
   - Check token expiration
   - Review API key setup

### Debugging Tools

1. **Backend Logs**
   ```bash
   # PM2 logs
   pm2 logs
   
   # Heroku logs
   heroku logs --tail
   ```

2. **Frontend Debugging**
   - React Native Debugger
   - Flipper
   - Console logs

3. **Network Issues**
   - Ping tests
   - Port scanning
   - SSL certificate check

This deployment guide should help you successfully deploy OpenTalk to production. Remember to start with a staging environment before deploying to production!
