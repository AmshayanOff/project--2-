const express = require("express");
const router = express.Router();
const mechanicController = require("../controllers/mechanicController");

router.get("/:mechanicId/requests", mechanicController.getMechanicRequests);
router.patch("/:mechanicId/availability", mechanicController.setAvailability);
router.patch("/:mechanicId/requests/:requestId/status", mechanicController.handleStatusUpdate);
router.post("/:mechanicId/requests/:requestId/message", mechanicController.sendMessage);

module.exports = router;
