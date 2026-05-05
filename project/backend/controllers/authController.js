const jwt = require("jsonwebtoken");
const userModel = require("../models/userModel");
const { validateProfileUpdate } = require("../utils/validation");

async function register(req, res) {
  const { name, email, password, phone, role, vehicle, specialization, workshop } = req.body;
  if (!name || !email || !password || !phone || !role) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const existing = await userModel.findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ message: "Email already in use" });
  }

  const user = await userModel.createUser({ name, email, password, phone, role, vehicle, specialization, workshop });
  res.status(201).json({ user });
}

async function login(req, res) {
  const { email, password, role } = req.body;
  if (!email || !password || !role) {
    return res.status(400).json({ message: "Missing credentials" });
  }

  const user = await userModel.findUserByEmailAndPassword(email, password, role);
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = jwt.sign(
    { id: user._id || user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || "YourSuperStrongSecret",
    { expiresIn: "7d" }
  );
  res.json({ token, user });
}

async function updateProfile(req, res) {
  const { id } = req.params;
  const updates = req.body;

  if (!id) {
    return res.status(400).json({ message: "User ID required" });
  }

  // Validate all profile fields
  const { valid, errors } = validateProfileUpdate(updates);
  if (!valid) {
    return res.status(400).json({ message: "Validation failed", errors });
  }

  // Prevent email from being updated
  delete updates.email;

  try {
    const user = await userModel.updateUser(id, updates);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: "Failed to update profile", error: error.message });
  }
}

async function uploadProfilePhoto(req, res) {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "User ID required" });
  }

  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    // Create file URL path
    const fileUrl = `/uploads/profile-photos/${req.file.filename}`;

    // Update user with profile photo URL
    const user = await userModel.updateUser(id, { profilePhoto: fileUrl });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ 
      message: "Profile photo uploaded successfully",
      user,
      photoUrl: fileUrl 
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to upload profile photo", error: error.message });
  }
}

module.exports = { register, login, updateProfile, uploadProfilePhoto };
