const Listing = require("../modals/Listing.js");
const Review = require("../modals/review.js");

module.exports.listingReviews = async (req, res) => {
  const listing = await Listing.findById(req.params.id).populate({
    path: "reviews",
    populate: { path: "author" },
  });
  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  const reviews = [...listing.reviews].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const total = reviews.length;
  const average = total
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
    : null;
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    counts[r.rating] = (counts[r.rating] || 0) + 1;
  });

  res.render("reviews/index.ejs", { listing, reviews, total, average, counts });
};

module.exports.createReview = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }

  const review = new Review(req.body.review);
  review.author = req.user._id;
  listing.reviews.push(review);

  await review.save();
  await listing.save();
  req.flash("success", "New review created!");
  res.redirect(`/listings/${listing._id}`);
};

module.exports.destroyReview = async (req, res) => {
  const { id, reviewId } = req.params;
  await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
  await Review.findByIdAndDelete(reviewId);
  req.flash("success", "Review deleted!");
  res.redirect(req.query.from === "mine" ? "/reviews" : `/listings/${id}`);
};

module.exports.myReviews = async (req, res) => {
  const reviews = await Review.find({ author: req.user._id }).sort({ createdAt: -1 });
  const listings = await Listing.find({
    reviews: { $in: reviews.map((r) => r._id) },
  }).select("title reviews");

  const listingByReview = {};
  listings.forEach((l) =>
    l.reviews.forEach((rid) => {
      listingByReview[rid.toString()] = l;
    })
  );

  res.render("reviews/mine.ejs", { reviews, listingByReview });
};
