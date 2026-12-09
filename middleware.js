const { listingSchema } = require("./Schema.js");
const ExpressError = require("./utils/ExpressError.js");
const Listing = require("./modals/Listing.js");
const Review = require("./modals/review.js");

const validateListing = (req, res, next) => {
  const { error } = listingSchema.validate(req.body);
  if (error) {
    const msg = error.details.map((el) => el.message).join(", ");
    throw new ExpressError(400, msg);
  }
  next();
};

const isLoggedIn = (req, res, next) => {
  if (!req.user) {
    req.flash("error", "You must be logged in first!");
    return res.redirect("/login");
  }
  next();
};

const isOwner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
      req.flash("error", "Listing you requested does not exist!");
      return res.redirect("/listings");
    }
    if (!listing.owner || !listing.owner.equals(req.user._id)) {
      req.flash("error", "You are not the owner of this listing.");
      return res.redirect(`/listings/${id}`);
    }
    next();
  } catch (err) {
    next(err);
  }
};

const isReviewAuthor = async (req, res, next) => {
  try {
    const { id, reviewId } = req.params;
    const review = await Review.findById(reviewId);
    if (!review) {
      req.flash("error", "Review not found!");
      return res.redirect(`/listings/${id}`);
    }
    if (!review.author || !review.author.equals(req.user._id)) {
      req.flash("error", "You do not have permission to delete this review.");
      return res.redirect(`/listings/${id}`);
    }
    next();
  } catch (err) {
    next(err);
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user) {
    req.flash("error", "You must be logged in first!");
    return res.redirect("/login");
  }
  if (req.user.role !== "admin") {
    req.flash("error", "Access denied: Admins only.");
    return res.redirect("/listings");
  }
  next();
};

module.exports = { validateListing, isLoggedIn, isOwner, isReviewAuthor, isAdmin };
