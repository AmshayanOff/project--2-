const paymentModel = require("../models/paymentModel");
const requestModel = require("../models/requestModel");
const userModel = require("../models/userModel");

/**
 * Payment validation
 */
const validatePayment = (data) => {
  const errors = {};

  if (!data.amount || data.amount <= 0) {
    errors.amount = "Amount must be greater than 0";
  }

  if (!["card", "bank_transfer", "mobile_payment", "cash"].includes(data.paymentMethod)) {
    errors.paymentMethod = "Invalid payment method";
  }

  if (data.paymentMethod === "card") {
    if (!data.cardNumber || !/^\d{16}$/.test(data.cardNumber.replace(/\s/g, ''))) {
      errors.cardNumber = "Invalid card number";
    }
    if (!data.expiryDate || !/^\d{2}\/\d{2}$/.test(data.expiryDate)) {
      errors.expiryDate = "Invalid expiry date (MM/YY)";
    }
    if (!data.cvv || !/^\d{3,4}$/.test(data.cvv)) {
      errors.cvv = "Invalid CVV";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Process payment for a request
 */
async function processPayment(req, res) {
  try {
    const { requestId, amount, paymentMethod, cardNumber, expiryDate, cvv } = req.body;
    const { driverId } = req.params;

    // Validate input
    const { valid, errors } = validatePayment({
      amount,
      paymentMethod,
      cardNumber,
      expiryDate,
      cvv
    });

    if (!valid) {
      return res.status(400).json({ message: "Validation failed", errors });
    }

    // Fetch request
    const request = await requestModel.getRequestById(requestId);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.driverId.toString() !== driverId) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // Verify amount matches quoted amount
    if (request.quotedAmount && Math.abs(request.quotedAmount - amount) > 0.01) {
      return res.status(400).json({ message: "Payment amount does not match quoted amount" });
    }

    // Create payment record
    const payment = await paymentModel.createPayment({
      requestId,
      driverId,
      mechanicId: request.mechanicId,
      amount,
      paymentMethod,
      cardDetails: paymentMethod === "card" ? {
        last4: cardNumber.slice(-4),
        brand: getCardBrand(cardNumber)
      } : undefined,
      status: "processing",
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    // Simulate payment gateway call (replace with real API in production)
    const gatewayResult = await processWithPaymentGateway(payment, {
      cardNumber: paymentMethod === "card" ? cardNumber : undefined,
      expiryDate: paymentMethod === "card" ? expiryDate : undefined,
      cvv: paymentMethod === "card" ? cvv : undefined,
      amount,
      currency: "LKR"
    });

    if (!gatewayResult.success) {
      await paymentModel.updatePaymentStatus(payment.transactionId, "failed", {
        errorCode: gatewayResult.errorCode,
        errorMessage: gatewayResult.errorMessage,
        gatewayResponse: gatewayResult.response
      });

      return res.status(400).json({
        message: "Payment processing failed",
        error: gatewayResult.errorMessage,
        transactionId: payment.transactionId
      });
    }

    // Update payment status to completed
    const completedPayment = await paymentModel.updatePaymentStatus(payment.transactionId, "completed", {
      gatewayTransactionId: gatewayResult.transactionId,
      gatewayResponse: gatewayResult.response
    });

    // Update request with payment info
    await requestModel.updateRequestStatus(
      requestId,
      "payment_accepted",
      amount,
      undefined,
      undefined,
      undefined,
      paymentMethod
    );

    res.json({
      message: "Payment processed successfully",
      payment: completedPayment,
      transactionId: payment.transactionId
    });
  } catch (error) {
    res.status(500).json({
      message: "Payment processing error",
      error: error.message
    });
  }
}

/**
 * Get payment history for driver
 */
async function getPaymentHistory(req, res) {
  try {
    const { driverId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const skip = (page - 1) * limit;
    const { payments, total } = await paymentModel.getPaymentsByUser(
      driverId,
      "driver",
      parseInt(limit),
      skip
    );

    res.json({
      payments,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch payment history", error: error.message });
  }
}

/**
 * Refund payment
 */
async function refundTransaction(req, res) {
  try {
    const { transactionId } = req.params;
    const { refundReason } = req.body;

    if (!refundReason || refundReason.length < 10) {
      return res.status(400).json({ message: "Refund reason must be at least 10 characters" });
    }

    const payment = await paymentModel.refundPayment(transactionId, refundReason);

    // Update request status
    if (payment.requestId) {
      await requestModel.updateRequestStatus(payment.requestId, "refunded");
    }

    res.json({
      message: "Payment refunded successfully",
      payment
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

/**
 * Get payment statistics (admin)
 */
async function getPaymentStats(req, res) {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: "startDate and endDate required" });
    }

    const stats = await paymentModel.getPaymentStats(
      new Date(startDate),
      new Date(endDate)
    );

    res.json({ stats });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch payment stats", error: error.message });
  }
}

/**
 * Helper: Simulate payment gateway processing
 * In production, integrate with Stripe, PayPal, or local payment gateway
 */
async function processWithPaymentGateway(payment, details) {
  try {
    // Simulate API call with random success rate (90% in demo)
    const isSuccess = Math.random() < 0.9;

    if (!isSuccess) {
      return {
        success: false,
        errorCode: "PAYMENT_DECLINED",
        errorMessage: "Card declined. Please try another payment method.",
        response: { statusCode: 402 }
      };
    }

    // Return successful response
    return {
      success: true,
      transactionId: `GW-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      response: {
        statusCode: 200,
        message: "Payment accepted",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      success: false,
      errorCode: "GATEWAY_ERROR",
      errorMessage: "Payment gateway error: " + error.message,
      response: null
    };
  }
}

/**
 * Helper: Detect card brand
 */
function getCardBrand(cardNumber) {
  const number = cardNumber.replace(/\D/g, '');
  if (/^4/.test(number)) return "visa";
  if (/^5[1-5]/.test(number)) return "mastercard";
  if (/^3[47]/.test(number)) return "amex";
  if (/^6(?:011|5)/.test(number)) return "discover";
  return "unknown";
}

module.exports = {
  processPayment,
  getPaymentHistory,
  refundTransaction,
  getPaymentStats
};
