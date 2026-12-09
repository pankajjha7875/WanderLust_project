require("dotenv").config();
const mongoose = require("mongoose");
const Listing = require("../modals/Listing.js");
const User = require("../modals/User.js");

const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/Wanderlust";
const username = process.argv[2];

if (!username) {
  console.error("Usage: node init/assignOwner.js <username>");
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(MONGO_URL);
    const user = await User.findOne({ username });
    if (!user) {
      console.error(`User "${username}" not found.`);
      process.exitCode = 1;
      return;
    }

    const result = await Listing.updateMany(
      { owner: { $exists: false } },
      { $set: { owner: user._id } }
    );
    console.log(`Assigned "${user.username}" as owner on ${result.modifiedCount} listing(s).`);
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
