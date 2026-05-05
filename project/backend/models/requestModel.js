const mongoose = require("mongoose");
const userModel = require("./userModel");

const serviceRequestSchema = new mongoose.Schema({
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  mechanicId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  status: {
    type: String,
    enum: ["searching", "accepted", "on_the_way", "arrived", "quoted", "payment_sent", "payment_accepted", "payment_rejected", "repairing", "payment_pending", "completed", "cancelled", "declined"],
    default: "searching",
  },
  issue: { type: String, required: true },
  requestedSpecialization: { type: String, default: "General Service" },
  location: { type: String, required: true },
  mechanicLocation: { type: String, default: "" },
  timestamp: { type: Date, default: Date.now },
  eta: { type: String, default: null },
  quotedAmount: { type: Number, default: null },
  payment: { type: Number, default: null },
  repairStartTime: { type: Date, default: null },
  repairEndTime: { type: Date, default: null },
  rating: { type: Number, min: 1, max: 5, default: null },
  review: { type: String, default: "" },
  rejectedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  paymentMethod: { type: String, enum: ["card", "cash", null] },
  messages: [
    {
      senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      text: { type: String, required: true },
      timestamp: { type: Date, default: Date.now },
      role: { type: String, enum: ["driver", "mechanic"] },
    }
  ],
  cancellationReason: { type: String, default: "" },
}, { strictPopulate: false });

const ServiceRequest = mongoose.model("ServiceRequest", serviceRequestSchema);

async function createRequest({ driverId, issue, location, requestedSpecialization, mechanicId = null }) {
  const request = await ServiceRequest.create({
    driverId,
    mechanicId: mechanicId || null,
    status: mechanicId ? "accepted" : "searching",
    issue,
    requestedSpecialization,
    location,
  });
  return request;
}

async function getRequestById(id) {
  return ServiceRequest.findById(id).exec();
}

async function getRequestsByDriver(driverId) {
  return ServiceRequest.find({ driverId }).populate("mechanicId").sort({ timestamp: -1 }).exec();
}

async function getRequestsByMechanic(mechanicId) {
  const mechanic = await userModel.findUserById(mechanicId);
  if (!mechanic) return [];

  // Find requests matching their specialization that are either assigned to them OR waiting for any mechanic (not rejected by this one)
  return ServiceRequest.find({
    $or: [
      { mechanicId },
      {
        status: "searching",
        requestedSpecialization: mechanic.specialization,
        rejectedBy: { $ne: mechanicId }
      }
    ]
  }).populate("driverId").sort({ timestamp: -1 }).exec();
}

async function getAllRequests() {
  return ServiceRequest.find({}).populate("driverId").populate("mechanicId").sort({ timestamp: -1 }).exec();
}

async function updateRequestStatus(requestId, status, payment, locationArg, quotedAmount, mechanicLocation, paymentMethod, eta) {
  const request = await ServiceRequest.findById(requestId).exec();
  if (!request) return null;

  if (status) request.status = status;
  if (payment !== undefined) request.payment = payment;
  if (locationArg) request.location = locationArg; // driver location updates
  if (quotedAmount !== undefined) request.quotedAmount = quotedAmount;
  if (mechanicLocation) request.mechanicLocation = mechanicLocation;
  if (paymentMethod !== undefined) request.paymentMethod = paymentMethod;
  if (eta !== undefined) request.eta = eta;

  if (status === "repairing") {
    request.repairStartTime = new Date();
  }
  if (status === "payment_pending") {
    request.repairEndTime = new Date();
  }

  if (status === "payment_accepted" && request.quotedAmount) {
    request.payment = request.quotedAmount;
  }

  await request.save();

  if ((status === "completed" || status === "cancelled") && request.mechanicId) {
    await userModel.setAvailability(request.mechanicId, true);
  }

  return request;
}

module.exports = {
  createRequest,
  getRequestById,
  getRequestsByDriver,
  getRequestsByMechanic,
  getAllRequests,
  updateRequestStatus,
  acceptRequest: async (requestId, mechanicId, eta) => {
    const request = await ServiceRequest.findById(requestId).exec();
    if (!request || request.status !== "searching") return null;

    request.mechanicId = mechanicId;
    request.status = "accepted";
    if (eta) request.eta = eta;
    await request.save();

    await userModel.setAvailability(mechanicId, false);
    return request;
  },
  rejectRequest: async (requestId, mechanicId) => {
    const request = await ServiceRequest.findById(requestId).exec();
    if (!request) return null;

    if (!request.rejectedBy.includes(mechanicId)) {
      request.rejectedBy.push(mechanicId);
      await request.save();
    }
    return request;
  },
  cancelRequest: async (requestId, reason) => {
    const request = await ServiceRequest.findById(requestId).exec();
    if (!request) return null;
    request.status = "cancelled";
    request.cancellationReason = reason || "Cancelled by user";
    await request.save();

    if (request.mechanicId) {
      await userModel.setAvailability(request.mechanicId, true);
    }
    return request;
  },
  submitRating: async (requestId, rating, review) => {
    const request = await ServiceRequest.findById(requestId).exec();
    if (!request) return null;
    request.rating = rating;
    request.review = review;
    request.status = "completed"; // Automatically complete when rated
    await request.save();

    if (request.mechanicId) {
      await userModel.setAvailability(request.mechanicId, true);
    }
    return request;
  },
  sendMessage: async (requestId, senderId, text, role) => {
    const request = await ServiceRequest.findById(requestId).exec();
    if (!request) return null;
    request.messages.push({ senderId, text, role, timestamp: new Date() });
    await request.save();
    return request;
  }
};
