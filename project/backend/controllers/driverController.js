const requestModel = require("../models/requestModel");
const userModel = require("../models/userModel");

async function sendEmergency(req, res) {
  const { driverId } = req.params;
  const { issue, requestedSpecialization, location, mechanicId } = req.body;

  const driver = await userModel.findUserById(driverId);
  if (!driver || driver.role !== "driver") {
    return res.status(404).json({ message: "Driver not found" });
  }

  if (!issue || !location) {
    return res.status(400).json({ message: "issue and location are required" });
  }

  // If mechanicId is provided, validate that mechanic exists
  if (mechanicId) {
    const mechanic = await userModel.findUserById(mechanicId);
    if (!mechanic || mechanic.role !== "mechanic") {
      return res.status(404).json({ message: "Mechanic not found" });
    }
  }

  const request = await requestModel.createRequest({
    driverId,
    issue,
    location,
    requestedSpecialization,
    mechanicId: mechanicId || null,
  });

  res.status(201).json({ request });
}

async function getDriverRequests(req, res) {
  const { driverId } = req.params;
  const driver = await userModel.findUserById(driverId);

  if (!driver || driver.role !== "driver") {
    return res.status(404).json({ message: "Driver not found" });
  }

  const requests = await requestModel.getRequestsByDriver(driverId);
  res.json({ requests });
}

async function updateProgress(req, res) {
  const { requestId } = req.params;
  const { status, payment, location: newLocation, paymentMethod } = req.body;

  const request = await requestModel.updateRequestStatus(requestId, status, payment, newLocation, undefined, undefined, paymentMethod);
  if (!request) {
    return res.status(404).json({ message: "Request not found" });
  }

  res.json({ request });
}

async function submitRating(req, res) {
  const { requestId } = req.params;
  const { rating, review } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Invalid rating (1-5)" });
  }

  const request = await requestModel.submitRating(requestId, rating, review);
  if (!request) {
    return res.status(404).json({ message: "Request not found" });
  }

  res.json({ request });
}

// Helper function to calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function getNearbyMechanics(req, res) {
  const { driverId } = req.params;
  const { location, specialization, radius = 25 } = req.query;

  const driver = await userModel.findUserById(driverId);
  if (!driver || driver.role !== "driver") {
    return res.status(404).json({ message: "Driver not found" });
  }

  if (!location) {
    return res.status(400).json({ message: "location is required" });
  }

  // Parse driver location
  const [driverLat, driverLon] = location.split(",").map(Number);
  if (isNaN(driverLat) || isNaN(driverLon)) {
    return res.status(400).json({ message: "Invalid location format" });
  }

  // Get all active, available mechanics
  const query = { role: "mechanic", status: "active", available: true };
  if (specialization) {
    query.specialization = specialization;
  }

  const mechanics = await userModel.listUsers("mechanic");
  const availableMechanics = mechanics.filter(
    (m) => m.available && m.status === "active" && (!specialization || m.specialization === specialization)
  );

  // Generate random locations for mechanics (since they don't have location data stored)
  // In a real app, mechanics would have location data from accepting requests
  const radiusKm = parseInt(radius);
  const nearbyMechanics = availableMechanics
    .map((mechanic) => {
      // Generate a pseudo-random location near the driver
      const randomLat = driverLat + (Math.random() - 0.5) * (radiusKm / 111);
      const randomLon = driverLon + (Math.random() - 0.5) * (radiusKm / (111 * Math.cos((driverLat * Math.PI) / 180)));
      const distance = calculateDistance(driverLat, driverLon, randomLat, randomLon);

      return {
        ...mechanic,
        distance: distance.toFixed(2),
        latitude: randomLat,
        longitude: randomLon,
      };
    })
    .filter((m) => parseFloat(m.distance) <= radiusKm)
    .sort((a, b) => {
      // Sort by rating first, then by distance
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return parseFloat(a.distance) - parseFloat(b.distance);
    });

  res.json({ mechanics: nearbyMechanics });
}

async function cancelRequest(req, res) {
  const { requestId } = req.params;
  const { reason } = req.body;

  const request = await requestModel.cancelRequest(requestId, reason);
  if (!request) {
    return res.status(404).json({ message: "Request not found" });
  }

  res.json({ request });
}

async function sendMessage(req, res) {
  const { requestId } = req.params;
  const { senderId, text } = req.body;

  if (!text) return res.status(400).json({ message: "Message text required" });

  const request = await requestModel.sendMessage(requestId, senderId, text, "driver");
  if (!request) return res.status(404).json({ message: "Request not found" });

  res.json({ request });
}

module.exports = { sendEmergency, getDriverRequests, updateProgress, submitRating, getNearbyMechanics, cancelRequest, sendMessage };
