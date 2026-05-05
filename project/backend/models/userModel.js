const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  role: { type: String, required: true, enum: ["driver", "mechanic", "admin"] },
  vehicle: { type: String },
  specialization: { type: String },
  workshop: { type: String },
  gender: { type: String },
  birthday: { type: Date },
  language: { type: String },
  status: { type: String, default: "active", enum: ["active", "pending", "suspended"] },
  available: { type: Boolean, default: false },
  averageRating: { type: Number, default: 0 },
  totalRatings: { type: Number, default: 0 },
  joined: { type: Date, default: Date.now },
});

userSchema.methods.toSafe = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const User = mongoose.models.User || mongoose.model("User", userSchema);

async function createUser(payload) {
  const mechanicAvailable = payload.role === "mechanic";
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(payload.password, salt);

  const user = await User.create({
    ...payload,
    password: hashedPassword,
    available: mechanicAvailable,
  });

  return user.toSafe();
}

async function findUserByEmail(email) {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).exec();
  return user ? user.toSafe() : null;
}

async function findUserByEmailAndPassword(email, password, role) {
  const user = await User.findOne({ email: email.toLowerCase().trim(), role }).exec();
  if (!user) return null;

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) return null;

  return user.toSafe();
}

async function findUserById(id) {
  const user = await User.findById(id).exec();
  return user ? user.toSafe() : null;
}

async function listUsers(role) {
  const query = role ? { role } : {};
  const users = await User.find(query).exec();
  return users.map((u) => u.toSafe());
}

async function updateStatus(id, status) {
  const user = await User.findByIdAndUpdate(id, { status }, { new: true }).exec();
  return user ? user.toSafe() : null;
}

async function setAvailability(id, available) {
  const user = await User.findByIdAndUpdate(id, { available }, { new: true }).exec();
  return user ? user.toSafe() : null;
}

async function updateRating(id, newRating) {
  const user = await User.findById(id).exec();
  if (!user) return null;

  const currentTotal = user.averageRating * user.totalRatings;
  user.totalRatings += 1;
  user.averageRating = (currentTotal + newRating) / user.totalRatings;

  await user.save();
  return user.toSafe();
}

async function findAvailableMechanic(specializationArg) {
  const query = { role: "mechanic", status: "active", available: true };
  if (specializationArg) {
    query.specialization = specializationArg;
  }
  return User.findOne(query).sort({ averageRating: -1 }).exec(); // Prioritize high-rated mechanics
}

async function updateUser(id, updates) {
  const user = await User.findById(id);
  if (!user) return null;
  
  if (updates.name !== undefined) user.name = updates.name;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.vehicle !== undefined) user.vehicle = updates.vehicle;
  if (updates.gender !== undefined) user.gender = updates.gender;
  if (updates.birthday !== undefined) user.birthday = updates.birthday === "" ? null : updates.birthday;
  if (updates.language !== undefined) user.language = updates.language;

  // Mechanics specific fields
  if (updates.workshop !== undefined) user.workshop = updates.workshop;
  if (updates.specialization !== undefined) user.specialization = updates.specialization;

  await user.save();
  return user.toSafe();
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserByEmailAndPassword,
  findUserById,
  listUsers,
  updateStatus,
  setAvailability,
  updateRating,
  findAvailableMechanic,
  updateUser,
  User,
};
