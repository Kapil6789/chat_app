# Chat App - Backend Server

A real-time chat application backend built with Node.js, Express, Prisma ORM, and Socket.io for real-time messaging.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Running the Server](#running-the-server)
- [Database Setup](#database-setup)
- [API Endpoints](#api-endpoints)
- [Socket.io Events](#socketio-events)
- [Middleware](#middleware)
- [Error Handling](#error-handling)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

---

## ✨ Features

### User Management
- ✅ User registration with avatar upload
- ✅ Secure login with JWT authentication
- ✅ User profile management
- ✅ User search functionality
- ✅ Friend request system
- ✅ Friend list management
- ✅ Notifications for friend requests

### Chat & Messaging
- ✅ One-on-one direct messaging
- ✅ Group chat creation and management
- ✅ Add/remove members from groups
- ✅ Rename group chats
- ✅ Message history retrieval
- ✅ File attachments support
- ✅ Real-time messaging with Socket.io

### Real-time Features
- ✅ Live message delivery
- ✅ Online user status
- ✅ Typing indicators
- ✅ Join/leave notifications
- ✅ Real-time friend request notifications

### Admin Features
- ✅ Admin authentication with secret key
- ✅ Dashboard statistics
- ✅ User management
- ✅ Chat management
- ✅ Message monitoring

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Express.js** | Web framework |
| **Node.js** | Runtime environment |
| **Prisma ORM** | Database management |
| **PostgreSQL** | Database |
| **Socket.io** | Real-time communication |
| **JWT** | Authentication |
| **Bcrypt** | Password hashing |
| **Multer** | File upload handling |
| **Cloudinary** | Cloud storage for images |
| **Nodemon** | Development auto-reload |

---

## 📁 Project Structure

```
servers/
├── index.js                          # Main server file
├── package.json                      # Dependencies
├── .env.example                      # Environment template
├── constants/
│   ├── config.js                     # CORS and config settings
│   └── events.js                     # Socket.io event names
├── controllers/
│   ├── users.js                      # User logic (auth, search, friends)
│   ├── chat.js                       # Chat logic (groups, messages)
│   └── admin.js                      # Admin logic (dashboard, management)
├── routes/
│   ├── user.js                       # User endpoints
│   ├── chat.js                       # Chat endpoints
│   └── admin.js                      # Admin endpoints
├── middleware/
│   ├── auth.js                       # JWT authentication & authorization
│   ├── error.js                      # Error handling middleware
│   └── multer.js                     # File upload configuration
├── lib/
│   ├── helper.js                     # Utility functions
│   ├── validator.js                  # Input validation
│   └── validators.js                 # Express validators
├── models/
│   └── message.js                    # Message model logic
├── utils/
│   ├── features.js                   # Helper features
│   └── utility.js                    # Utility functions
├── prisma/
│   ├── schema.prisma                 # Database schema
│   └── connector.js                  # Prisma client initialization
├── seeders/
│   ├── user.js                       # User seeding
│   └── chat.js                       # Chat seeding
└── generated/
    └── prisma/                       # Prisma generated files
```

---

## 🚀 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- PostgreSQL database
- Cloudinary account (for image uploads)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/Kapil6789/chat_app.git
   cd chat_app/servers
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```

4. **Configure .env** (see [Environment Setup](#environment-setup))

5. **Run database migrations**
   ```bash
   npm run migrate:dev
   ```

6. **Start the server**
   ```bash
   npm run dev
   ```

---

## 🔐 Environment Setup

Create a `.env` file in the `servers` folder with:

```env
# Server Configuration
PORT=5000
NODE_ENV=DEVELOPMENT

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/chat_app

# JWT
JWT_SECRET=your_jwt_secret_key_here

# Admin
ADMIN_SECRET_KEY=your_admin_secret_key

# Cloudinary (Image Upload)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Client URL
CLIENT_URL=http://localhost:5173
```

### Generate Secure Keys

```bash
# Generate JWT Secret (Node.js)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Or use openssl
openssl rand -hex 32
```

---

## 📟 Running the Server

### Development
```bash
npm run dev
# Uses nodemon for auto-reload on file changes
```

### Production
```bash
npm start
# Direct node execution
```

### Server will start on
```
http://localhost:5000
```

### Health Check
```bash
curl http://localhost:5000/
# Response: "Hello World - Chat App Server is running!"
```

---

## 💾 Database Setup

### Initialize Prisma
```bash
npx prisma init
```

### Create Database
```bash
npx prisma migrate dev --name init
```

### View Database (Prisma Studio)
```bash
npx prisma studio
# Opens UI at http://localhost:5555
```

### Seed Database
```bash
npm run seed
```

### Reset Database
```bash
npx prisma migrate reset
# Drops database, recreates it, and runs migrations
```

---

## 🔌 API Endpoints

### Base URL
```
http://localhost:5000/api/v1
```

### User Endpoints
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/user/new` | No | Register new user |
| POST | `/user/login` | No | Login user |
| GET | `/user/me` | Yes | Get my profile |
| GET | `/user/logout` | Yes | Logout |
| GET | `/user/search` | Yes | Search users |
| GET | `/user/friends` | Yes | Get friends list |
| GET | `/user/notifications` | Yes | Get friend requests |
| PUT | `/user/sendrequest` | Yes | Send friend request |
| PUT | `/user/acceptrequest` | Yes | Accept friend request |

### Chat Endpoints
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/chat/new` | Yes | Create group chat |
| GET | `/chat/my` | Yes | Get my chats |
| GET | `/chat/my/groups` | Yes | Get my groups |
| GET | `/chat/:id` | Yes | Get chat details |
| GET | `/chat/:id/messages` | Yes | Get messages |
| POST | `/chat/:id/message` | Yes | Send message |
| PUT | `/chat/addmembers` | Yes | Add members |
| PUT | `/chat/removemembers` | Yes | Remove members |
| PUT | `/chat/rename` | Yes | Rename group |
| PUT | `/chat/leave` | Yes | Leave group |
| DELETE | `/chat/:id` | Yes | Delete chat |

### Admin Endpoints
| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/admin/login` | No | Admin login |
| GET | `/admin/dashboard` | Admin | View stats |
| GET | `/admin/users` | Admin | Get all users |
| GET | `/admin/chats` | Admin | Get all chats |

---

## 🔄 Socket.io Events

### Server Emits
| Event | Data | Purpose |
|-------|------|---------|
| `NEW_MESSAGE` | `{chatId, message}` | New message received |
| `NEW_MESSAGE_ALERT` | `{chatId}` | Message alert |
| `NEW_REQUEST` | `{data}` | New friend request |
| `ONLINE_USERS` | `[userIds]` | Online users list |
| `CHAT_JOINED` | `{chat}` | User joined chat |
| `CHAT_LEAVED` | `{chat}` | User left chat |

### Server Listens
| Event | Data | Purpose |
|-------|------|---------|
| `NEW_MESSAGE` | `{chatId, members, message}` | Handle new message |
| `START_TYPING` | `{chatId, members}` | User typing |
| `STOP_TYPING` | `{chatId, members}` | Stopped typing |
| `CHAT_JOINED` | `{members}` | Join chat |
| `CHAT_LEAVED` | `{members}` | Leave chat |

---

## 🛡️ Middleware

### Authentication (`auth.js`)
- **isAuthenticated**: Verifies JWT token from cookies or Authorization header
- **adminOnly**: Verifies admin token
- **socketAuthenticator**: Authenticates Socket.io connections

### Error Handling (`error.js`)
- **TryCatch**: Wrapper for async error handling
- **errorMiddleware**: Express error middleware for global error handling
- **ErrorHandler**: Custom error class

### File Upload (`multer.js`)
- **singleAvatar**: Upload single avatar image
- **attachmentsMulter**: Upload multiple file attachments

---

## ⚠️ Error Handling

### Custom ErrorHandler
```javascript
throw new ErrorHandler("Error message", statusCode);
```

### Status Codes
- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

### Error Response Format
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## 🧪 Testing

### Using Test HTML Frontend
```bash
# Open in browser
file:///path/to/clients/test.html
```

### Using Node.js Test Script
```bash
cd clients
npm install
npm run test
```

### Manual Testing with cURL
```bash
# Register user
curl -X POST http://localhost:5000/api/v1/user/new \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"Test@1234"}'

# Login
curl -X POST http://localhost:5000/api/v1/user/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"Test@1234"}'
```

---

## 🔧 Troubleshooting

### Common Issues

#### 1. **CORS Errors**
```
Error: CORS policy blocked request
```
**Solution**: Check CORS configuration in `constants/config.js`
```javascript
const corsOptions = {
  origin: [
    "http://localhost:5173",
    "http://localhost:4173",
    process.env.CLIENT_URL,
  ],
  credentials: true,
};
```

#### 2. **Database Connection Error**
```
Error: Could not connect to database
```
**Solution**: 
- Check DATABASE_URL in .env
- Ensure PostgreSQL is running
- Verify credentials

#### 3. **JWT Authentication Failed**
```
Error: Invalid token
```
**Solution**:
- Ensure JWT_SECRET is set
- Check token format: `Authorization: Bearer token_here`
- Token may have expired

#### 4. **Cloudinary Upload Failed**
```
Error: Cloudinary configuration missing
```
**Solution**: Set Cloudinary credentials in .env
```env
CLOUDINARY_CLOUD_NAME=xxx
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx
```

#### 5. **Socket.io Connection Failed**
```
Error: WebSocket connection failed
```
**Solution**:
- Check CORS settings
- Ensure server is running
- Check firewall/network

### Debug Mode

Enable detailed logging:
```javascript
// Add to index.js
console.log('DEBUG: Socket connected', socket.id);
console.log('DEBUG: User authenticated', socket.user);
```

---

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Socket.io Documentation](https://socket.io/docs/)
- [JWT Documentation](https://jwt.io/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review error logs in console
3. Check `.env` configuration
4. Ensure all dependencies are installed

---

## 📝 Development Guidelines

### Code Structure
- Controllers: Business logic
- Routes: API endpoints
- Middleware: Request processing
- Models: Data models
- Utils: Helper functions

### Best Practices
- Use try-catch for async operations
- Validate user input
- Implement proper error handling
- Use Prisma for database queries
- Keep middleware lean

### Adding New Features
1. Define database schema in `schema.prisma`
2. Run migrations: `npm run migrate:dev`
3. Create controller logic
4. Define routes
5. Add middleware if needed
6. Test with client

---

## 📄 License

ISC

---

## 👨‍💻 Author

Kapil

---

**Last Updated**: May 7, 2026
