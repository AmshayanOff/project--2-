# Setup Instructions for Updated MechAlert System

## Step 1: Install/Update Dependencies

### Backend
```bash
cd backend
npm install
```

### Frontend
```bash
cd frontend
npm install
# or if using bun
bun install
```

---

## Step 2: Configure Google Maps API

### 2.1 Get Google Maps API Key
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable the following APIs:
   - **Maps JavaScript API**
   - **Geocoding API**
   - **Distance Matrix API**
4. Create API key (Credentials → Create Credentials → API Key)
5. Restrict the key to prevent unauthorized usage

### 2.2 Update Frontend HTML
Edit `frontend/index.html` and replace the Google Maps script:

```html
<!-- BEFORE (placeholder) -->
<script async defer src="https://maps.googleapis.com/maps/api/js?key=YOUR_GOOGLE_MAPS_API_KEY"></script>

<!-- AFTER (with your actual API key) -->
<script async defer src="https://maps.googleapis.com/maps/api/js?key=AIzaSyD_YOUR_ACTUAL_KEY_HERE"></script>
```

---

## Step 3: Environment Variables

### Backend `.env` (if using environment file)
```
PORT=4000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

### Frontend `.env.local` (if needed)
```
VITE_API_URL=http://localhost:4000/api
```

---

## Step 4: Start the Application

### Terminal 1: Backend Server
```bash
cd backend
npm run dev
# or
npm start
```

The server should start on `http://localhost:4000`

### Terminal 2: Frontend Development Server
```bash
cd frontend
npm run dev
# or if using bun
bun run dev
```

The frontend should open at `http://localhost:5173` (or similar)

---

## Step 5: Test the Features

### 5.1 Create Test Users
1. Register as a **Driver**
   - Name: Test Driver
   - Email: driver@test.com
   - Vehicle: Toyota Camry

2. Register as a **Mechanic** (multiple specializations)
   - Name: John Mechanic
   - Email: mechanic@test.com
   - Specialization: Engine Issues
   
   - Name: Sarah Spark
   - Email: sarah@test.com
   - Specialization: Electrical

3. Register as an **Admin** (optional)
   - For monitoring system

### 5.2 Test the Driver Flow
1. **Login as Driver**
2. **Trigger Location**: Accept browser location request
3. **Select Service**: Click on any service card (e.g., "Engine Issues ⚙️")
4. **Modal Opens**: Should show mechanics map
5. **Select Mechanic**: Click on mechanic name or marker on map
6. **Describe Issue**: Type something in the issue description
7. **Submit**: Click "Request Mechanic" button
8. **Check Request**: Should appear in "Active Requests" section

### 5.3 Test Rating System
1. Set request status to "arrived" (via Admin or direct DB)
2. Click "Confirm Completion & Rate" button
3. Select stars and optional review
4. Submit rating
5. Request moves to "Request History"

---

## Step 6: Troubleshooting

### Google Maps Not Showing
- [ ] Check API key is correct in `index.html`
- [ ] Verify Maps JavaScript API is enabled in Google Cloud
- [ ] Check browser console for errors
- [ ] Ensure location permission is granted

### Mechanics Not Showing Up
- [ ] Verify mechanics are created in database
- [ ] Check mechanic `available` flag is `true`
- [ ] Verify mechanic `status` is `"active"`
- [ ] Ensure specialization matches selected service

### API Errors
- [ ] Check backend console for error messages
- [ ] Verify MongoDB connection
- [ ] Check API_URL in frontend env matches backend port
- [ ] Review error response in browser Network tab

### Location Not Working
- [ ] Grant location permission to browser
- [ ] Check HTTPS (some browsers require it)
- [ ] Verify `use-location` hook is functioning
- [ ] Check browser console for geolocation errors

---

## Database Notes

### Seeding Test Data
To create test mechanics for development:

```javascript
// backend/seed.js example
const mechanics = [
  {
    name: "John Engine Expert",
    email: "john@mechanics.com",
    phone: "0771234567",
    specialization: "Engine Issues",
    workshop: "John's Workshop",
    available: true,
    status: "active"
  },
  {
    name: "Sarah Electrical",
    email: "sarah@mechanics.com",
    phone: "0779876543",
    specialization: "Electrical",
    workshop: "Sarah's Auto",
    available: true,
    status: "active"
  }
  // ... add more
];
```

### Resetting Database (Development Only)
```bash
# MongoDB
db.users.deleteMany({})
db.servicerequests.deleteMany({})
```

---

## File Changes Summary

### Backend Files Modified
- `controllers/driverController.js` - Added `getNearbyMechanics()`, updated `sendEmergency()`
- `models/requestModel.js` - Updated `createRequest()` to accept `mechanicId`
- `routes/drivers.js` - Added new route for nearby mechanics

### Frontend Files Modified
- `pages/DriverDashboard.tsx` - Complete redesign with new flow
- `lib/api.ts` - Added `getNearbyMechanics()`, updated `submitRating()`
- Created `components/MechanicsMap.tsx` - New Google Maps component
- `index.html` - Added Google Maps script tag

---

## Performance Optimization

### Refetch Intervals
- **Mechanics Query**: 5 seconds (auto-update as mechanics become available)
- **Requests Query**: 5 seconds (track status changes)
- Adjust these in `DriverDashboard.tsx` `refetchInterval` property

### Caching
React Query automatically caches:
- Driver requests
- Nearby mechanics
- User information

Clear cache manually if needed:
```typescript
queryClient.invalidateQueries({ queryKey: ["driverRequests", driverId] });
```

---

## Production Deployment Checklist

- [ ] Hide Google Maps API key (use environment variables)
- [ ] Enable CORS properly
- [ ] Implement rate limiting on API endpoints
- [ ] Add input validation on all endpoints
- [ ] Use HTTPS for all connections
- [ ] Implement proper logging
- [ ] Set up error monitoring (Sentry, etc.)
- [ ] Configure database backups
- [ ] Test with production data

---

## Need Help?

Check the `IMPLEMENTATION_SUMMARY.md` for detailed technical documentation about the new features.
