const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");

router.get("/overview", adminController.getOverview);
router.get("/users", adminController.listUsers);
router.patch("/users/:userId/status", adminController.updateUserStatus);
router.get("/requests", adminController.getRequests);
router.get("/payments", adminController.getPayments);
router.get("/ratings", adminController.getRatings);
router.get("/ratings/stats", adminController.getRatingsStats);
router.get("/ratings/mechanic/:mechanicId", adminController.getMechanicRatings);

module.exports = router;
