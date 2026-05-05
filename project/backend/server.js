require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const { connectDb } = require("./db");

const authRoutes = require("./routes/auth");
const driverRoutes = require("./routes/drivers");
const mechanicRoutes = require("./routes/mechanics");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 4000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

(async () => {
  await connectDb();

  app.use(cors({ origin: FRONTEND_URL, credentials: true }));
  app.use(express.json());
  app.use(morgan("dev"));

  // Serve static files from uploads directory
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  app.get("/", (req, res) => res.json({ message: "MechAlert API is running" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/drivers", driverRoutes);
  app.use("/api/mechanics", mechanicRoutes);
  app.use("/api/admin", adminRoutes);

  app.use((req, res) => res.status(404).json({ message: "Endpoint not found" }));

  app.listen(PORT, () => {
    console.log(`MechAlert backend listening on port ${PORT}`);
  });
})();
