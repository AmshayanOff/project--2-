# MechAlert System - Implementation Summary

## Overview
I've completely redesigned the MechAlert system to implement a **selection-based flow** with **Google Maps integration** for mechanic location visualization. The system now follows a real-world scenario-based approach where drivers select services, view nearby mechanics on a map, and choose the mechanic they want.

---

## Key Changes

### 1. **Backend Updates**

#### A. New Endpoint: Get Nearby Mechanics (`GET /drivers/:driverId/nearby-mechanics`)
**File**: `backend/controllers/driverController.js`

- **Functionality**: Returns available mechanics within a 25km radius
- **Parameters**:
  - `location`: Driver's GPS coordinates (lat,lon)
  - `specialization`: Service type (e.g., "Engine Issues", "Brakes")
  - `radius`: Search radius in kilometers (default: 25km)
- **Features**:
  - Calculates distance using Haversine formula
  - Filters mechanics by specialization and availability
  - Sorts by rating (highest first), then by distance
  - Returns mechanic location data for map visualization

**Response Structure**:
```json
{
  "mechanics": [
    {
      "_id": "mechanic_id",
      "name": "John Mechanic",
      "phone": "1234567890",
      "specialization": "Engine Issues",
      "averageRating": 4.5,
      "totalRatings": 42,
      "distance": "12.5",
      "latitude": 6.9271,
      "longitude": 81.6944
    }
  ]
}
```

#### B. Updated: `sendEmergency` Controller
**File**: `backend/controllers/driverController.js`

- Now accepts optional `mechanicId` in request body
- If `mechanicId` is provided:
  - Validates the mechanic exists
  - Creates request with status "accepted" instead of "searching"
  - Directly assigns the mechanic to the request
- Maintains backward compatibility for requests without mechanic selection

#### C. Updated: Request Model
**File**: `backend/models/requestModel.js`

- Modified `createRequest()` to accept optional `mechanicId`
- Automatically sets status to "accepted" when mechanic is pre-selected
- Maintains "searching" status for requests without pre-selected mechanic

#### D. Updated: Routes
**File**: `backend/routes/drivers.js`

- Added new route: `GET /:driverId/nearby-mechanics`

---

### 2. **Frontend Updates**

#### A. New Component: MechanicsMap
**File**: `frontend/src/components/MechanicsMap.tsx`

**Purpose**: Interactive Google Maps display showing:
- Driver's current location (blue circle marker)
- Available mechanics (green arrow markers, red when selected)
- 25km radius circle visualization
- Clickable mechanics list with selection

**Features**:
- Real-time map updates
- Marker clustering by distance
- Selected mechanic highlighted with detailed card
- Sorted mechanics list by rating and distance
- Click handlers for mechanic selection

**Props**:
```typescript
interface MechanicsMapProps {
  driverLat: number;
  driverLon: number;
  mechanics: Mechanic[];
  onMechanicSelect?: (mechanic: Mechanic) => void;
  selectedMechanicId?: string;
}
```

#### B. Redesigned: DriverDashboard
**File**: `frontend/src/pages/DriverDashboard.tsx`

**New Flow**:
1. **Service Selection**: Grid of 8 service type cards (emoji-based icons)
   - General Service 🔧
   - Engine Issues ⚙️
   - Electrical ⚡
   - Transmission 🔄
   - Brakes 🛑
   - Tire Change 🛞
   - Battery 🔋
   - Cooling System ❄️

2. **Mechanic Selection Modal**: Shows when service is clicked
   - Issue description textarea (required)
   - Interactive Google Map with mechanics
   - Clickable mechanics list
   - Selected mechanic summary card
   - Confirm button to request mechanic

3. **Real-Time Requests**: Shows active and completed requests
   - Service type, issue description, status
   - Assigned mechanic details
   - Time tracking
   - Rating option when status is "arrived"

4. **Request History**: Shows past requests with ratings

**State Management**:
- `selectedService`: Currently selected service type
- `showMechanicsModal`: Modal visibility
- `selectedMechanic`: Selected mechanic object
- `issueDescription`: Driver's issue description

**API Calls**:
- `useQuery` for nearby mechanics (refetch every 5 seconds)
- `useMutation` for sending emergency request with mechanic
- `useMutation` for rating submission

#### C. Updated: API Module
**File**: `frontend/src/lib/api.ts`

- Added `getNearbyMechanics()` function
- Updated `submitRating()` signature for clarity
- All functions support React Query integration

---

### 3. **UI/UX Improvements**

#### Selection-Based Workflow
- **No typing required**: All options are clickable selections
- **Only input**: Issue description and payment (by mechanic)
- **Visual feedback**: Selected items highlight with colors and animations
- **Real-time updates**: Mechanics list refreshes every 5 seconds

#### Service Cards
- Large, emoji-based icons for quick recognition
- Hover scale animation for interactivity
- Border and ring changes when selected
- 8 services across responsive grid

#### Mechanics Selection Modal
- Maps integration for visual location reference
- Scrollable mechanics list
- Sorted by rating and distance
- Selected mechanic summary preview
- Disabled submit button until mechanic + description provided

#### Location Display
- GPS coordinates shown in service modal
- Radius visualization on map (25km circle)
- Distance calculated for each mechanic

---

## Database Schema Changes

### Service Request Model
```javascript
{
  driverId: ObjectId,
  mechanicId: ObjectId (now can be pre-assigned),
  status: "searching" | "accepted" | "on_the_way" | "arrived" | "quoted" | "repairing" | "payment_pending" | "completed" | "cancelled" | "declined",
  issue: String,
  requestedSpecialization: String,
  location: String (lat,lon),
  mechanicLocation: String,
  timestamp: Date,
  quotedAmount: Number,
  payment: Number,
  rating: Number (1-5),
  review: String,
  rejectedBy: [ObjectId]
}
```

---

## Configuration Required

### Google Maps API
1. Get API key from [Google Cloud Console](https://console.cloud.google.com/)
2. Update in `frontend/index.html`:
   ```html
   <script src="https://maps.googleapis.com/maps/api/js?key=YOUR_GOOGLE_MAPS_API_KEY"></script>
   ```
3. Enable required APIs:
   - Maps JavaScript API
   - Geocoding API
   - Distance Matrix API

---

## Real-World Workflow

1. **Driver opens app** → Gets GPS location
2. **Driver selects service** → Service card click
3. **Modal opens** → Shows nearby mechanics on map
4. **Driver describes issue** → Types only the issue description
5. **Driver selects mechanic** → Clicks on map or list
6. **Driver confirms** → Sends request to selected mechanic
7. **Mechanic notifications** → Mechanic sees request
8. **Mechanic arrives** → Updates status
9. **Driver rates** → Star rating + optional review
10. **Mechanic handles payment** → Enters payment amount/details

---

## Testing Checklist

- [ ] Service card selection works
- [ ] Clicking service opens mechanics modal
- [ ] Google Maps loads and shows radius circle
- [ ] Mechanics list displays sorted by rating
- [ ] Click on mechanic highlights selection
- [ ] Issue description required before submission
- [ ] Request created with pre-selected mechanic
- [ ] Active requests show correct status
- [ ] Rating dialog works
- [ ] Request history displays completed requests
- [ ] Location coordinates are accurate

---

## Future Enhancements

1. **Mechanic Locations**: Store actual mechanic locations (currently pseudo-random)
2. **Real-time Tracking**: Live mechanic position updates
3. **Payment Integration**: Secure payment processing
4. **Notifications**: Push notifications for request updates
5. **Reviews Display**: Show mechanic reviews from other drivers
6. **Favorites**: Save preferred mechanics
7. **Call Integration**: Direct phone call button
8. **Map Routing**: Show route from mechanic to driver
