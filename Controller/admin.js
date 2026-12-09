const Listing = require("../modals/Listing.js");
const Booking = require("../modals/Booking.js");
const Review = require("../modals/review.js");
const User = require("../modals/User.js");

module.exports.dashboard = async (req, res) => {
  const [listingCount, userCount, bookingCount, reviewCount, confirmedBookings, recentBookings] =
    await Promise.all([
      Listing.countDocuments(),
      User.countDocuments(),
      Booking.countDocuments(),
      Review.countDocuments(),
      Booking.find({ status: "confirmed" }).select("totalPrice"),
      Booking.find({}).populate("listing").populate("user", "username email").sort({ createdAt: -1 }).limit(5),
    ]);

  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  res.render("admin/dashboard.ejs", {
    stats: { listingCount, userCount, bookingCount, reviewCount, totalRevenue },
    recentBookings,
  });
};

module.exports.listListings = async (req, res) => {
  const listings = await Listing.find({});
  res.render("admin/listings.ejs", { listings });
};

module.exports.destroyListing = async (req, res) => {
  await Listing.findByIdAndDelete(req.params.id);
  req.flash("success", "Listing deleted by admin.");
  res.redirect("/admin/listings");
};

module.exports.listBookings = async (req, res) => {
  const bookings = await Booking.find({})
    .populate("listing")
    .populate("user", "username email")
    .sort({ createdAt: -1 });
  res.render("admin/bookings.ejs", { bookings });
};

module.exports.updateBookingStatus = async (req, res) => {
  const { status } = req.body;
  if (!["confirmed", "cancelled"].includes(status)) {
    req.flash("error", "Invalid booking status.");
    return res.redirect("/admin/bookings");
  }
  await Booking.findByIdAndUpdate(req.params.id, { status });
  req.flash("success", `Booking marked as ${status}.`);
  res.redirect("/admin/bookings");
};

module.exports.destroyBooking = async (req, res) => {
  await Booking.findByIdAndDelete(req.params.id);
  req.flash("success", "Booking deleted.");
  res.redirect("/admin/bookings");
};

module.exports.listReviews = async (req, res) => {
  const [reviews, listings] = await Promise.all([
    Review.find({}).populate("author", "username").sort({ createdAt: -1 }),
    Listing.find({}).select("title reviews"),
  ]);

  const listingByReview = {};
  listings.forEach((l) =>
    l.reviews.forEach((rid) => {
      listingByReview[rid.toString()] = l;
    })
  );

  res.render("admin/reviews.ejs", { reviews, listingByReview });
};

module.exports.destroyReview = async (req, res) => {
  const { id } = req.params;
  await Listing.updateMany({ reviews: id }, { $pull: { reviews: id } });
  await Review.findByIdAndDelete(id);
  req.flash("success", "Review deleted.");
  res.redirect("/admin/reviews");
};

module.exports.listUsers = async (req, res) => {
  const users = await User.find({}).select("username email role");
  res.render("admin/users.ejs", { users });
};

module.exports.updateUserRole = async (req, res) => {
  const { role } = req.body;
  if (!["user", "admin"].includes(role)) {
    req.flash("error", "Invalid user role.");
    return res.redirect("/admin/users");
  }
  if (req.params.id === req.user._id.toString() && role !== "admin") {
    req.flash("error", "You cannot remove your own admin role.");
    return res.redirect("/admin/users");
  }
  await User.findByIdAndUpdate(req.params.id, { role });
  req.flash("success", `User role updated to ${role}.`);
  res.redirect("/admin/users");
};
