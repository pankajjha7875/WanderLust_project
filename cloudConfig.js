const cloudinary = require("cloudinary").v2;
const multer = require("multer");
const ExpressError = require("./utils/ExpressError.js");

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new ExpressError(400, "Only PNG, JPG, JPEG, or WEBP images are allowed."));
    }
    cb(null, true);
  },
});

const uploadToCloudinary = (buffer, folder = "wanderlust_DEV") =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder }, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    stream.end(buffer);
  });

module.exports = {
  cloudinary,
  storage,
  upload,
  uploadToCloudinary,
};
