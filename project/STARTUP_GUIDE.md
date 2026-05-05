# MechAlert System - Startup Guide

## ✅ Issue Fixed: "Failed to Fetch" Error

The main issue causing the login/register "fail to fetch" error was:
- **Backend FRONTEND_URL was set to port 8080 instead of 5173**
- This caused CORS to reject requests from Vite's dev server (port 5173)

### Fixed in `.env`:
```bash
# BEFORE (WRONG)
FRONTEND_URL=http://localhost:8080

# AFTER (CORRECT)
FRONTEND_URL=http://localhost:5173
```

---

## 🚀 How to Start the System

### Step 1: Ensure MongoDB is Running
MongoDB must be accessible at `mongodb://localhost:27017`

**Windows:**
```powershell
# If MongoDB is installed
mongod

# Or if using MongoDB as a service
# It should be running automatically
```

**Check if MongoDB is running:**
```powershell
mongosh  # Should connect successfully
```

### Step 2: Start the Backend Server (Port 4000)

**Terminal 1 - Backend:**
```powershell
cd backend
npm install          # (if not already done)
npm run dev          # Uses nodemon for auto-reload
# Or: npm start      # For production
```

Expected output:
```
MechAlert backend listening on port 4000
MongoDB connected: mongodb://localhost:27017/mech-alert
```

### Step 3: Start the Frontend Server (Port 5173)

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm install          # (if not already done)
npm run dev          # Starts Vite dev server
```

Expected output:
```
VITE v5.4.19  ready in 234 ms

➜  Local:   http://localhost:5173/
```

### Step 4: Access the Application

Open your browser and navigate to:
```
http://localhost:5173
```

---

## 🔧 Troubleshooting

### "Failed to fetch" Error Still Appears?

1. **Check Backend is Running:**
   ```powershell
   curl http://localhost:4000/
   # Should return: {"message":"MechAlert API is running"}
   ```

2. **Check MongoDB is Running:**
   ```powershell
   mongosh
   # Should connect successfully
   ```

3. **Check Browser Console (F12):**
   - Network tab → look at failed requests
   - Check if request is going to `http://localhost:4000/api/...`

4. **Clear Browser Cache:**
   - Press Ctrl+Shift+Delete in browser
   - Clear all cache and cookies
   - Hard refresh: Ctrl+Shift+R

5. **Check Ports:**
   ```powershell
   netstat -ano | findstr :4000
   netstat -ano | findstr :5173
   netstat -ano | findstr :27017
   ```

### Port Already in Use?

**Find and kill process using port:**
```powershell
# For port 4000 (backend)
Get-Process -Id (Get-NetTCPConnection -LocalPort 4000).OwningProcess | Stop-Process

# For port 5173 (frontend)
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess | Stop-Process

# For port 27017 (MongoDB)
Get-Process -Id (Get-NetTCPConnection -LocalPort 27017).OwningProcess | Stop-Process
```

### CORS Errors in Console?

Make sure `.env` has:
```
FRONTEND_URL=http://localhost:5173
```
Then restart the backend server.

---

## 📝 Test Credentials

After the system starts, test with:

**Driver Account:**
- Email: `driver@test.com`
- Password: `password123`
- Role: Driver

**Mechanic Account:**
- Email: `mechanic@test.com`
- Password: `password123`
- Role: Mechanic

**Admin Account:**
- Email: `admin@test.com`
- Password: `password123`
- Role: Admin

If these don't exist, create them by registering.

---

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | Login user |
| `/api/auth/update/:id` | PUT | Update profile |
| `/api/drivers/:id/requests` | GET | Get driver requests |
| `/api/mechanics/:id/requests` | GET | Get mechanic requests |
| `/api/admin/overview` | GET | Admin dashboard stats |

All requests to `http://localhost:4000/api/...`

---

## 💾 Database Reset

If you need to clear the database:

```powershell
mongosh
use mech-alert
db.dropDatabase()
exit
```

Then restart the backend server and re-register users.

---

## ✅ Startup Checklist

- [ ] MongoDB is running (port 27017)
- [ ] Backend is running (port 4000)
- [ ] Frontend is running (port 5173)
- [ ] `.env` has `FRONTEND_URL=http://localhost:5173`
- [ ] Browser shows no CORS errors in console
- [ ] Can login/register without "fail to fetch" error

If all checked, your system should work! 🎉
