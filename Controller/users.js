const jwt = require("jsonwebtoken");
const User = require("../modals/User.js");
const { getJwtSecret } = require("../utils/secrets.js");

const issueToken = (res, user) => {
  const token = jwt.sign({ id: user._id }, getJwtSecret(), {
    expiresIn: "7d",
  });
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

module.exports.renderSignupForm = (req, res) => {
  res.render("users/signup.ejs");
};

module.exports.signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const user = await User.register(new User({ username, email }), password);
    issueToken(res, user);
    req.flash("success", "Welcome to Wanderlust!");
    res.redirect("/listings");
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/signup");
  }
};

module.exports.renderLoginForm = (req, res) => {
  res.render("users/login.ejs");
};

module.exports.login = (req, res) => {
  issueToken(res, req.user);
  req.flash("success", "Welcome back to Wanderlust!");
  res.redirect("/listings");
};

module.exports.logout = (req, res) => {
  res.clearCookie("token");
  req.flash("success", "You are logged out!");
  res.redirect("/listings");
};
