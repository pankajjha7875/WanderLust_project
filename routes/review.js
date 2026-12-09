const express = require("express");
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isReviewAuthor } = require("../middleware.js");
const reviewController = require("../Controller/reviews.js");

const listingReviewRouter = express.Router({ mergeParams: true });
const reviewRouter = express.Router();

listingReviewRouter
  .route("/")
  .get(wrapAsync(reviewController.listingReviews))
  .post(isLoggedIn, wrapAsync(reviewController.createReview));

listingReviewRouter.delete(
  "/:reviewId",
  isLoggedIn,
  isReviewAuthor,
  wrapAsync(reviewController.destroyReview)
);

reviewRouter.get("/", isLoggedIn, wrapAsync(reviewController.myReviews));

module.exports = { listingReviewRouter, reviewRouter };
