/**
 * Security Middleware for ConnectMeet Server
 *
 * 1. Security Headers: removes fingerprinting, sets nosniff, frame protection, referrer policy
 * 2. Rate Limiting: in-memory sliding-window limiter for auth and meeting endpoints
 * 3. Meeting ID Validation: validates xxx-yyyy-zzz format before DB queries
 */

// In-memory request store for rate limiting: key -> [timestamp, timestamp, ...]
const requestCounters = new Map();

// Periodic cleanup of stale rate limiter records (runs every 5 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of requestCounters.entries()) {
    const valid = timestamps.filter((t) => now - t < 15 * 60 * 1000);
    if (valid.length === 0) {
      requestCounters.delete(key);
    } else {
      requestCounters.set(key, valid);
    }
  }
}, 5 * 60 * 1000);

/**
 * Creates a rate limiter middleware
 * @param {object} options
 * @param {number} options.windowMs - Time window in milliseconds (e.g. 15 * 60 * 1000)
 * @param {number} options.max - Max requests allowed in the window
 * @param {string} options.message - Error message on limit exceeded
 */
export const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 100, message = 'Too many requests, please try again later.' }) => {
  return (req, res, next) => {
    // Identify by IP address and route
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const key = `${ip}:${req.baseUrl || req.path}`;
    const now = Date.now();

    const timestamps = requestCounters.get(key) || [];
    // Keep only timestamps within the sliding window
    const recent = timestamps.filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      const retryAfter = Math.ceil((recent[0] + windowMs - now) / 1000);
      res.setHeader('Retry-After', retryAfter > 0 ? retryAfter : 1);
      return res.status(429).json({
        status: 'error',
        message,
        retryAfterSeconds: retryAfter,
      });
    }

    recent.push(now);
    requestCounters.set(key, recent);
    next();
  };
};

/**
 * Sets essential security headers without heavy external dependencies
 */
export const securityHeaders = (req, res, next) => {
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Prevent clickjacking via iframes
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  // Enable XSS filtering
  res.setHeader('X-XSS-Protection', '1; mode=block');
  // Control referrer information sent in requests
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Disable caching for sensitive API responses
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  next();
};

/**
 * Validates meetingId param follows the standard pattern: xxx-yyyy-zzz
 */
export const validateMeetingId = (req, res, next) => {
  const meetingId = req.params.meetingId;
  if (!meetingId) {
    return next();
  }

  const pattern = /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/;
  if (!pattern.test(meetingId.toLowerCase())) {
    return res.status(400).json({
      status: 'error',
      message: `Invalid meeting ID format "${meetingId}". Must follow the pattern xxx-yyyy-zzz.`,
    });
  }

  // Normalize to lowercase
  req.params.meetingId = meetingId.toLowerCase();
  next();
};

// Rate limiter presets
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 login/register attempts per 15 minutes
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

export const meetingCreationLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 meeting creations per minute
  message: 'Meeting creation limit reached. Please wait a moment before creating another meeting.',
});

