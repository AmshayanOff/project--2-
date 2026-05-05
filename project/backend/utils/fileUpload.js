const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, "../uploads/profile-photos");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const userId = req.params.id || req.body.userId;
    const fileExt = path.extname(file.originalname);
    const fileName = `profile_${userId}_${Date.now()}${fileExt}`;
    cb(null, fileName);
  }
});

// File filter - accept all common image formats
const fileFilter = (req, file, cb) => {
  // Accept all file formats for profile photos
  // Common image formats: jpg, jpeg, png, gif, webp, bmp, svg, tiff
  const allowedMimes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/bmp",
    "image/svg+xml",
    "image/tiff",
    "image/x-icon", // .ico files
    "image/vnd.adobe.photoshop", // .psd files
  ];

  // If no mime type restriction needed, accept all
  cb(null, true);
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

module.exports = upload;
