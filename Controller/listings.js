const Listing = require("../modals/Listing.js");
const { uploadToCloudinary } = require("../cloudConfig.js");

const normalizeImageField = (data, { keepExistingIfBlank = false } = {}) => {
  const normalized = { ...data };
  if (typeof normalized.image === "string") {
    const trimmed = normalized.image.trim();
    if (trimmed) {
      normalized.image = { url: trimmed, filename: "listingimage" };
    } else if (keepExistingIfBlank) {
      delete normalized.image;
    } else {
      delete normalized.image;
    }
  }
  return normalized;
};

module.exports.renderHome = (req, res) => {
  res.render("listings/home.ejs");
};

module.exports.renderPrivacy = (req, res) => {
  res.render("info.ejs", {
    title: "Privacy Policy",
    body: "Wanderlust respects your privacy and only uses your account and booking information to manage your stays and reviews.",
  });
};

module.exports.renderTerms = (req, res) => {
  res.render("info.ejs", {
    title: "Terms of Service",
    body: "By using Wanderlust, you agree to provide accurate listing and booking details and treat hosts and guests respectfully.",
  });
};

const CATEGORY_PATTERNS = {
  trending: null,
  beachfront: /beach|sea|ocean|coast|island|villa/i,
  mountains: /mountain|hill|alps|cabin|lodge|peak|valley/i,
  cities: /city|urban|loft|penthouse|downtown|apartment|new york|tokyo|paris|london/i,
  pools: /pool|resort|swim|oasis/i,
  camping: /camp|tent|glamp|forest|woods|treehouse/i,
  castles: /castle|palace|heritage|fort|manor/i,
  farms: /farm|cottage|countryside|barn|ranch/i,
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports.index = async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category.trim().toLowerCase() : "";
  const sort = typeof req.query.sort === "string" ? req.query.sort : "";
  const maxPrice = Number(req.query.maxPrice);

  const filter = {};
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { title: regex },
      { location: regex },
      { country: regex },
      { description: regex },
    ];
  }
  if (category && CATEGORY_PATTERNS[category]) {
    const catRegex = CATEGORY_PATTERNS[category];
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ title: catRegex }, { description: catRegex }, { location: catRegex }] },
    ];
  }
  if (!Number.isNaN(maxPrice) && maxPrice > 0) {
    filter.price = { $lte: maxPrice };
  }

  let query = Listing.find(filter);
  if (sort === "price_asc") query = query.sort({ price: 1 });
  else if (sort === "price_desc") query = query.sort({ price: -1 });

  const allListings = await query;
  res.render("listings/index.ejs", {
    allListings,
    searchQuery: q,
    activeCategory: category,
    sort,
    maxPrice: !Number.isNaN(maxPrice) && maxPrice > 0 ? maxPrice : "",
  });
};

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate({
      path: "reviews",
      populate: { path: "author" },
    })
    .populate("owner");
  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }
  res.render("show.ejs", { listing });
};

module.exports.createListing = async (req, res) => {
  const listingData = normalizeImageField(req.body.listing);
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer);
    listingData.image = { url: result.secure_url, filename: result.public_id };
  }
  const newListing = new Listing(listingData);
  newListing.owner = req.user._id;
  await newListing.save();
  req.flash("success", "New listing created!");
  res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    req.flash("error", "Listing you requested does not exist!");
    return res.redirect("/listings");
  }
  res.render("listings/edit.ejs", { listing });
};

module.exports.updateListing = async (req, res) => {
  const { id } = req.params;
  const updatedData = normalizeImageField(req.body.listing, { keepExistingIfBlank: true });
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer);
    updatedData.image = { url: result.secure_url, filename: result.public_id };
  }
  await Listing.findByIdAndUpdate(id, updatedData);
  req.flash("success", "Listing updated!");
  res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
  await Listing.findByIdAndDelete(req.params.id);
  req.flash("success", "Listing deleted!");
  res.redirect("/listings");
};
