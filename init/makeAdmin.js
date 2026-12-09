require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../modals/User.js");

const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/Wanderlust";
const username = process.argv[2];

if (!username) {
  console.error("Usage: node init/makeAdmin.js <username>");
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(MONGO_URL);
    const user = await User.findOneAndUpdate(
      { username },
      { role: "admin" },
      { new: true }
    );
    if (!user) {
      console.error(`User "${username}" not found.`);
      process.exitCode = 1;
    } else {
      console.log(`Promoted "${user.username}" (${user.email}) to admin.`);
    }
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
