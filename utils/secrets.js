/**
 * Resolve the session encryption/signing secret from environment variables.
 */
const getSessionSecret = () =>
  process.env.SECRET || process.env.SESSION_SECRET || "wanderlust-secret";

/**
 * Resolve the JWT signing/verification secret from environment variables.
 */
const getJwtSecret = () =>
  process.env.JWT_SECRET ||
  process.env.SECRET ||
  process.env.SESSION_SECRET ||
  "wanderlust-jwt-secret";

module.exports = { getSessionSecret, getJwtSecret };
