const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const mongoose = require("mongoose");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const { MongoStore, createWebCryptoAdapter } = require("connect-mongo");
const flash = require("connect-flash");
const ExpressError = require("./utils/ExpressError.js");
const { getSessionSecret, getJwtSecret } = require("./utils/secrets.js");
const User = require("./modals/User.js");

const userRouter = require("./routes/user.js");
const listingRouter = require("./routes/listing.js");
const { listingReviewRouter, reviewRouter } = require("./routes/review.js");
const { listingBookingRouter, bookingRouter } = require("./routes/booking.js");
const adminRouter = require("./routes/admin.js");
const listingController = require("./Controller/listings.js");

const app = express();
const PORT = process.env.PORT || 8080;
const dbUrl =
  process.env.ATLASDB_URL ||
  process.env.MONGO_URL ||
  "mongodb://127.0.0.1:27017/Wanderlust";

// ===== Database =====
mongoose
  .connect(dbUrl)
  .then(() => console.log("connected to db"))
  .catch((err) => console.log(err));

// ===== View engine =====
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ===== Middleware =====
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
const sessionSecret = getSessionSecret();
if (!process.env.JWT_SECRET) {
  console.warn("Warning: JWT_SECRET is not set; using fallback secret.");
}

const store = MongoStore.create({
  mongoUrl: dbUrl,
  dbName: "Wanderlust",
  cryptoAdapter: createWebCryptoAdapter({ secret: sessionSecret }),
  touchAfter: 24 * 3600,
});

store.on("error", (err) => {
  console.log("ERROR in MONGO SESSION STORE", err);
});

app.use(cookieParser());
app.use(
  session({
    store,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);
app.use(flash());
app.use(passport.initialize());
passport.use(new LocalStrategy(User.authenticate()));

// Reads the JWT cookie on every request and sets req.user and flash locals
app.use(async (req, res, next) => {
  req.user = null;
  const token = req.cookies.token;
  if (token) {
    try {
      const payload = jwt.verify(token, getJwtSecret());
      req.user = await User.findById(payload.id);
    } catch (e) {
      res.clearCookie("token");
    }
  }
  res.locals.currentUser = req.user;
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.searchQuery = typeof req.query.q === "string" ? req.query.q : "";
  res.locals.activeCategory = typeof req.query.category === "string" ? req.query.category : "";
  next();
});

// ===== Routes =====
app.get("/favicon.ico", (req, res) => res.status(204).end());
app.use("/.well-known", (req, res) => res.status(204).end());

app.get("/", listingController.renderHome);
app.get("/privacy", listingController.renderPrivacy);
app.get("/terms", listingController.renderTerms);

app.use("/", userRouter);
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", listingReviewRouter);
app.use("/reviews", reviewRouter);
app.use("/listings/:id/bookings", listingBookingRouter);
app.use("/bookings", bookingRouter);
app.use("/admin", adminRouter);

// ===== 404 and error handler (must be last) =====
app.use((req, res, next) => {
  next(new ExpressError(404, "Page Not Found!"));
});

app.use((err, req, res, next) => {
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  if (statusCode >= 500) {
    console.error(err);
  } else if (statusCode === 404) {
    console.warn(`404 Not Found: ${req.method} ${req.originalUrl}`);
  }
  res.status(statusCode).render("error.ejs", { message: err.message || "Something went wrong" });
});

app.listen(PORT, () => {
  console.log(`server is running on port ${PORT}`);
});
