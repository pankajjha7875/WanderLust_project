const crypto = require("crypto");
const Booking = require("../modals/Booking.js");
const Listing = require("../modals/Listing.js");

const backWithError = (req, res, id, message) => {
  req.flash("error", message);
  return res.redirect(`/listings/${id}`);
};

const payWithError = (req, res, bookingId, message) => {
  req.flash("error", message);
  return res.redirect(`/bookings/${bookingId}/pay`);
};

const validateDemoPayment = (method, body) => {
  if (method === "card") {
    const digits = (body.cardNumber || "").replace(/\s+/g, "");
    if (!body.cardName || !body.cardName.trim()) return "Please enter the cardholder name.";
    if (!/^\d{16}$/.test(digits)) return "Please enter a valid 16-digit card number.";
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test((body.expiry || "").trim())) {
      return "Please enter card expiry in MM/YY format.";
    }
    if (!/^\d{3,4}$/.test((body.cvv || "").trim())) return "Please enter a valid 3 or 4 digit CVV.";
    return null;
  }
  if (method === "upi") {
    if (!/^[\w.-]+@[\w.-]+$/.test((body.upiId || "").trim())) {
      return "Please enter a valid UPI ID (e.g. name@upi).";
    }
    return null;
  }
  if (method === "netbanking") {
    if (!body.bank || !body.bank.trim()) return "Please select a bank.";
    return null;
  }
  return "Please select a valid payment method.";
};

module.exports.createBooking = async (req, res) => {
  const { id } = req.params;
  const { checkIn, checkOut, guests } = req.body.booking || {};

  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (!checkIn || !checkOut || isNaN(start) || isNaN(end)) {
    return backWithError(req, res, id, "Please choose valid check-in and check-out dates.");
  }
  if (start < today) {
    return backWithError(req, res, id, "Check-in date cannot be in the past.");
  }
  if (end <= start) {
    return backWithError(req, res, id, "Check-out must be after check-in.");
  }

  const clash = await Booking.findOne({
    listing: id,
    status: "confirmed",
    checkIn: { $lt: end },
    checkOut: { $gt: start },
  });
  if (clash) {
    return backWithError(req, res, id, "Those dates are already booked. Please choose different dates.");
  }

  const nights = Math.round((end - start) / (1000 * 60 * 60 * 24));
  const totalPrice = nights * (listing.price || 0);

  const booking = await Booking.create({
    listing: id,
    user: req.user._id,
    checkIn: start,
    checkOut: end,
    guests: Number(guests) || 1,
    totalPrice,
    status: "pending",
    paymentStatus: "pending",
  });

  res.redirect(`/bookings/${booking._id}/pay`);
};

module.exports.listBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("listing")
    .sort({ checkIn: 1 });
  res.render("bookings/index.ejs", { bookings });
};

module.exports.renderPayPage = async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).populate("listing");

  if (!booking || !booking.listing || booking.status === "cancelled") {
    return res.redirect("/bookings");
  }
  if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
    return res.redirect(`/bookings/${booking._id}/success`);
  }

  const nights = Math.max(1, Math.round((booking.checkOut - booking.checkIn) / (1000 * 60 * 60 * 24)));
  res.render("bookings/pay.ejs", { booking, nights });
};

module.exports.processPayment = async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).populate("listing");

  if (!booking || !booking.listing || booking.status === "cancelled") {
    return res.redirect("/bookings");
  }
  if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
    return res.redirect(`/bookings/${booking._id}/success`);
  }

  const { paymentMethod = "card", outcome } = req.body;
  if (outcome === "fail") {
    booking.paymentStatus = "failed";
    booking.paymentMethod = ["card", "upi", "netbanking"].includes(paymentMethod)
      ? paymentMethod
      : "card";
    await booking.save();
    return payWithError(req, res, booking._id, "Simulated payment declined. Please try again.");
  }

  const validationError = validateDemoPayment(paymentMethod, req.body);
  if (validationError) {
    return payWithError(req, res, booking._id, validationError);
  }

  const clash = await Booking.findOne({
    _id: { $ne: booking._id },
    listing: booking.listing._id,
    status: "confirmed",
    checkIn: { $lt: booking.checkOut },
    checkOut: { $gt: booking.checkIn },
  });
  if (clash) {
    return payWithError(req, res, booking._id, "Sorry, these dates were just booked by someone else.");
  }

  booking.status = "confirmed";
  booking.paymentStatus = "paid";
  booking.paymentMethod = paymentMethod;
  booking.paymentId = `PAY_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  booking.paidAt = new Date();
  await booking.save();

  req.flash("success", "Payment successful! Booking confirmed.");
  res.redirect(`/bookings/${booking._id}/success`);
};

module.exports.bookingSuccess = async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).populate("listing");
  if (!booking) return res.redirect("/bookings");
  if (booking.status === "pending") return res.redirect(`/bookings/${booking._id}/pay`);
  res.render("bookings/success.ejs", { booking });
};

module.exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (booking) {
    booking.status = "cancelled";
    if (booking.paymentStatus === "paid") {
      booking.paymentStatus = "refunded";
    }
    await booking.save();
    req.flash("success", "Booking cancelled.");
  } else {
    req.flash("error", "Booking not found!");
  }
  res.redirect("/bookings");
};
