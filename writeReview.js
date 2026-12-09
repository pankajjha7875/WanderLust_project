const fs = require("fs");
const path = require("path");

const code = `const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
  comment: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  createdAt: { type: Date, default: Date.now },
  author: { type: Schema.Types.ObjectId, ref: "User" },
});

module.exports = mongoose.models.Review || mongoose.model("Review", reviewSchema);
`;

const file = path.join(__dirname, "modals", "Review.js");
fs.writeFileSync(file, code);

console.log("Written:", file);
console.log("File size:", fs.statSync(file).size, "bytes");

const mongoose = require("mongoose");
require("./modals/review.js");
console.log("Models registered:", mongoose.modelNames());
process.exit(0);