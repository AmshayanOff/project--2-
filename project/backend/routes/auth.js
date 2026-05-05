const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const upload = require("../utils/fileUpload");

router.post("/register", authController.register);
router.post("/login", authController.login);
router.put("/update/:id", authController.updateProfile);
router.post("/upload-photo/:id", upload.single("profilePhoto"), authController.uploadProfilePhoto);

module.exports = router;
