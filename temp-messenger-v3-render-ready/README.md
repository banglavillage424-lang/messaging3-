# Temporary Messenger v3

## Features
- Real-time messaging with Socket.io
- User authentication with JWT
- Online/offline status
- Read receipts
- Typing indicators
- Message history
- Responsive design
- Security features (helmet, rate limiting)

## Deploy to Render

### 1. Create MongoDB Atlas Database
- Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
- Create a free cluster
- Create a database user and get your connection string
- Replace `<password>` with your actual password in the URI

### 2. Set Environment Variables in Render
Go to your Render dashboard -> Environment and add:

```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/temp-messenger?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-change-this-to-something-random-and-long
SESSION_SECRET=your-session-secret-change-this-to-something-random-and-long
NODE_ENV=production
```

### 3. Deploy
- Connect your GitHub repo or upload this ZIP
- Build Command: `npm install`
- Start Command: `npm start`
- Select Node.js environment

## Local Development
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your values
3. Start MongoDB locally: `mongod`
4. Run: `npm run dev`

## API Endpoints
- POST `/api/auth/register` - Register
- POST `/api/auth/login` - Login
- POST `/api/auth/logout` - Logout
- GET `/api/users/online` - Online users
- POST `/api/messages` - Send message
- GET `/api/messages/:userId` - Get conversation
- GET `/api/messages/unread/count` - Unread count
- DELETE `/api/messages/:messageId` - Delete message

## Socket Events
- `authenticate` - Auth socket
- `private_message` - Send private message
- `typing` - Typing indicator
- `message_read` - Mark read
- `online_users`, `user_online`, `user_offline`, `new_message`, `user_typing`