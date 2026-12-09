const express = require("express");
const wrapAsync = require("../utils/wrapAsync.js");
const { isAdmin } = require("../middleware.js");
const adminController = require("../Controller/admin.js");

const router = express.Router();

// Protect all /admin routes
router.use(isAdmin);

router.get("/", wrapAsync(adminController.dashboard));

router.get("/listings", wrapAsync(adminController.listListings));
router.delete("/listings/:id", wrapAsync(adminController.destroyListing));

router.get("/bookings", wrapAsync(adminController.listBookings));
router.patch("/bookings/:id/status", wrapAsync(adminController.updateBookingStatus));
router.delete("/bookings/:id", wrapAsync(adminController.destroyBooking));

router.get("/reviews", wrapAsync(adminController.listReviews));
router.delete("/reviews/:id", wrapAsync(adminController.destroyReview));

router.get("/users", wrapAsync(adminController.listUsers));
router.patch("/users/:id/role", wrapAsync(adminController.updateUserRole));

module.exports = router;
