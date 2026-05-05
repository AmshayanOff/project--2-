const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  // Transaction identifiers
  transactionId: { type: String, unique: true, required: true, index: true },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceRequest", required: true },
  
  // Parties involved
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  mechanicId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  
  // Payment details
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "LKR" },
  
  // Payment status flow
  status: {
    type: String,
    enum: ["pending", "processing", "completed", "failed", "refunded", "cancelled"],
    default: "pending",
    index: true
  },
  
  // Payment method
  paymentMethod: {
    type: String,
    enum: ["card", "bank_transfer", "mobile_payment", "cash"],
    required: true
  },
  
  // Card details (encrypted in production)
  cardDetails: {
    last4: String,
    brand: String, // "visa", "mastercard", etc.
    expiryMonth: Number,
    expiryYear: Number
  },
  
  // Payment gateway response
  gatewayTransactionId: String,
  gatewayResponse: mongoose.Schema.Types.Mixed, // Store full response for debugging
  
  // Error tracking
  errorCode: String,
  errorMessage: String,
  retryCount: { type: Number, default: 0, max: 3 },
  
  // Fees & breakdown
  platformFee: { type: Number, default: 0 }, // Platform commission
  taxAmount: { type: Number, default: 0 },
  
  // Metadata
  metadata: mongoose.Schema.Types.Mixed,
  
  // Refund information
  refund: {
    refundId: String,
    refundedAmount: { type: Number, default: 0 },
    refundReason: String,
    refundedAt: Date,
    refundStatus: { type: String, enum: ["pending", "completed", "failed"] }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  completedAt: Date,
  
  // Additional metadata
  ipAddress: String,
  userAgent: String,
  notes: String
}, { timestamps: true });

// Index for common queries
paymentSchema.index({ driverId: 1, createdAt: -1 });
paymentSchema.index({ mechanicId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ createdAt: -1 });

const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);

// Helper functions
async function createPayment(paymentData) {
  // Generate unique transaction ID
  const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  
  const payment = await Payment.create({
    transactionId,
    ...paymentData,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  return payment;
}

async function updatePaymentStatus(transactionId, status, additionalData = {}) {
  const payment = await Payment.findOneAndUpdate(
    { transactionId },
    {
      status,
      updatedAt: new Date(),
      ...(status === "completed" && { completedAt: new Date() }),
      ...additionalData
    },
    { new: true }
  ).exec();
  
  return payment;
}

async function getPaymentsByUser(userId, role = "driver", limit = 50, skip = 0) {
  const query = role === "driver" ? { driverId: userId } : { mechanicId: userId };
  
  const payments = await Payment.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate("requestId driverId mechanicId")
    .exec();
  
  const total = await Payment.countDocuments(query);
  
  return { payments, total };
}

async function getPaymentStats(startDate, endDate) {
  const stats = await Payment.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        status: { $in: ["completed", "refunded"] }
      }
    },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalAmount: { $sum: "$amount" },
        avgAmount: { $avg: "$amount" }
      }
    }
  ]);
  
  return stats;
}

async function getPaymentByTransactionId(transactionId) {
  return Payment.findOne({ transactionId })
    .populate("requestId driverId mechanicId")
    .exec();
}

async function refundPayment(transactionId, refundReason) {
  if (refundReason.length < 10) {
    throw new Error("Refund reason must be at least 10 characters");
  }
  
  const payment = await Payment.findOne({ transactionId });
  
  if (!payment) {
    throw new Error("Payment not found");
  }
  
  if (payment.status !== "completed") {
    throw new Error("Only completed payments can be refunded");
  }
  
  if (payment.refund && payment.refund.refundStatus === "completed") {
    throw new Error("Payment already refunded");
  }
  
  const refundId = `REF-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  
  payment.status = "refunded";
  payment.refund = {
    refundId,
    refundedAmount: payment.amount,
    refundReason,
    refundedAt: new Date(),
    refundStatus: "completed"
  };
  payment.updatedAt = new Date();
  
  await payment.save();
  return payment;
}

module.exports = {
  Payment,
  createPayment,
  updatePaymentStatus,
  getPaymentsByUser,
  getPaymentStats,
  getPaymentByTransactionId,
  refundPayment
};
