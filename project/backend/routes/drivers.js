const express = require("express");
const router = express.Router();
const driverController = require("../controllers/driverController");

router.post("/:driverId/emergency", driverController.sendEmergency);
router.get("/:driverId/requests", driverController.getDriverRequests);
router.get("/:driverId/nearby-mechanics", driverController.getNearbyMechanics);
router.patch("/requests/:requestId/progress", driverController.updateProgress);
router.post("/requests/:requestId/rate", driverController.submitRating);
router.post("/requests/:requestId/cancel", driverController.cancelRequest);
router.post("/requests/:requestId/message", driverController.sendMessage);

module.exports = router;
