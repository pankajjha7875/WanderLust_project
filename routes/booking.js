const express = require("express");
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const bookingController = require("../Controller/bookings.js");

const listingBookingRouter = express.Router({ mergeParams: true });
const bookingRouter = express.Router();

listingBookingRouter.post("/", isLoggedIn, wrapAsync(bookingController.createBooking));

bookingRouter.get("/", isLoggedIn, wrapAsync(bookingController.listBookings));

bookingRouter
  .route("/:id/pay")
  .get(isLoggedIn, wrapAsync(bookingController.renderPayPage))
  .post(isLoggedIn, wrapAsync(bookingController.processPayment));

bookingRouter.get("/:id/success", isLoggedIn, wrapAsync(bookingController.bookingSuccess));
bookingRouter.delete("/:id", isLoggedIn, wrapAsync(bookingController.cancelBooking));

module.exports = { listingBookingRouter, bookingRouter };
