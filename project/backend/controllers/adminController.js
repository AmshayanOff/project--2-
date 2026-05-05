const userModel = require("../models/userModel");
const requestModel = require("../models/requestModel");

async function getOverview(req, res) {
  const allUsers = await userModel.listUsers();
  const totalUsers = allUsers.length;
  const activeMechanics = allUsers.filter((user) => user.role === "mechanic" && user.status === "active").length;
  const allRequests = await requestModel.getAllRequests();
  const requestsToday = allRequests.filter((r) => new Date(r.timestamp).toDateString() === new Date().toDateString()).length;
  const revenue = allRequests.reduce((sum, request) => sum + (request.payment || 0), 0);

  const recentActivity = allRequests
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5)
    .map((request) => {
      const driver = request.driverId?.name || "Unknown Driver";
      const mechanic = request.mechanicId?.name || "Unassigned mechanic";
      const status = request.status || "unknown status";
      let text = `Request ${request._id.toString().slice(-8).toUpperCase()} by ${driver} is ${status}`;

      if (status === "completed") {
        text = `Request ${request._id.toString().slice(-8).toUpperCase()} completed by ${mechanic}`;
      } else if (status === "accepted") {
        text = `Request ${request._id.toString().slice(-8).toUpperCase()} accepted by ${mechanic}`;
      } else if (status === "cancelled") {
        text = `Request ${request._id.toString().slice(-8).toUpperCase()} cancelled`;
      }

      return { text, time: new Date(request.timestamp).toLocaleString() };
    });

  res.json({ totalUsers, activeMechanics, requestsToday, revenue, recentActivity });
}

async function listUsers(req, res) {
  const { role } = req.query;
  const users = await userModel.listUsers(role);
  res.json({ users });
}

async function updateUserStatus(req, res) {
  const { userId } = req.params;
  const { status } = req.body;
  if (!status) return res.status(400).json({ message: "status is required" });

  const user = await userModel.updateStatus(userId, status);
  if (!user) return res.status(404).json({ message: "User not found" });

  res.json({ user });
}

async function getRequests(req, res) {
  const requests = await requestModel.getAllRequests();
  res.json({ requests });
}

async function getPayments(req, res) {
  const payments = (await requestModel.getAllRequests())
    .filter((r) => r.payment !== null)
    .map((r) => ({ 
      requestId: r._id, // Fixed: use ._id for MongoDB
      transactionId: r._id.toString().slice(-8).toUpperCase(),
      amount: r.payment, 
      status: r.status, 
      driverId: r.driverId,
      mechanicId: r.mechanicId,
      paymentMethod: r.paymentMethod,
      createdAt: r.timestamp
    }));
  res.json({ payments });
}

module.exports = { getOverview, listUsers, updateUserStatus, getRequests, getPayments, getRatings, getRatingsStats, getMechanicRatings, getTopRatedMechanics };

/**
 * Get all ratings across the system
 */
async function getRatings(req, res) {
  try {
    const { role, sortBy = "rating", order = "desc", limit = 100 } = req.query;

    const allRequests = await requestModel.getAllRequests();
    
    const ratings = allRequests
      .filter(r => r.rating !== null)
      .map(r => ({
        requestId: r._id,
        rating: r.rating,
        review: r.review,
        driverId: r.driverId?._id,
        driverName: r.driverId?.name,
        mechanicId: r.mechanicId?._id,
        mechanicName: r.mechanicId?.name,
        service: r.requestedSpecialization,
        createdAt: r.timestamp,
        status: r.status
      }))
      .sort((a, b) => {
        if (sortBy === "rating") {
          return order === "desc" ? b.rating - a.rating : a.rating - b.rating;
        } else if (sortBy === "date") {
          return order === "desc" 
            ? new Date(b.createdAt) - new Date(a.createdAt)
            : new Date(a.createdAt) - new Date(b.createdAt);
        }
        return 0;
      })
      .slice(0, parseInt(limit) || 100);

    res.json({ ratings, total: ratings.length });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch ratings", error: error.message });
  }
}

/**
 * Get ratings statistics
 */
async function getRatingsStats(req, res) {
  try {
    const allRequests = await requestModel.getAllRequests();
    const ratedRequests = allRequests.filter(r => r.rating !== null);
    
    const stats = {
      totalRatings: ratedRequests.length,
      averageRating: ratedRequests.length > 0 
        ? (ratedRequests.reduce((sum, r) => sum + r.rating, 0) / ratedRequests.length).toFixed(2)
        : 0,
      ratingDistribution: {
        5: ratedRequests.filter(r => r.rating === 5).length,
        4: ratedRequests.filter(r => r.rating === 4).length,
        3: ratedRequests.filter(r => r.rating === 3).length,
        2: ratedRequests.filter(r => r.rating === 2).length,
        1: ratedRequests.filter(r => r.rating === 1).length
      },
      topMechanics: await getTopRatedMechanics(5),
      recentRatings: ratedRequests
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10)
        .map(r => ({
          mechanicName: r.mechanicId?.name,
          rating: r.rating,
          review: r.review,
          date: r.timestamp
        }))
    };

    res.json({ stats });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch ratings stats", error: error.message });
  }
}

/**
 * Get top-rated mechanics
 */
async function getTopRatedMechanics(limit = 5) {
  const allUsers = await userModel.listUsers("mechanic");
  
  return allUsers
    .filter(m => m.totalRatings > 0)
    .sort((a, b) => {
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return b.totalRatings - a.totalRatings;
    })
    .slice(0, limit)
    .map(m => ({
      id: m._id,
      name: m.name,
      rating: m.averageRating.toFixed(2),
      totalRatings: m.totalRatings,
      specialization: m.specialization,
      workshop: m.workshop
    }));
}

/**
 * Get ratings for a specific mechanic
 */
async function getMechanicRatings(req, res) {
  try {
    const { mechanicId } = req.params;
    
    const mechanic = await userModel.findUserById(mechanicId);
    if (!mechanic) {
      return res.status(404).json({ message: "Mechanic not found" });
    }

    const allRequests = await requestModel.getAllRequests();
    const mechanicRatings = allRequests
      .filter(r => r.mechanicId._id.toString() === mechanicId && r.rating !== null)
      .map(r => ({
        requestId: r._id,
        rating: r.rating,
        review: r.review,
        driverName: r.driverId?.name,
        service: r.requestedSpecialization,
        createdAt: r.timestamp
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      mechanic: {
        id: mechanic._id,
        name: mechanic.name,
        rating: mechanic.averageRating.toFixed(2),
        totalRatings: mechanic.totalRatings,
        specialization: mechanic.specialization,
        workshop: mechanic.workshop
      },
      ratings: mechanicRatings
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch mechanic ratings", error: error.message });
  }
}
