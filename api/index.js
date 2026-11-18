import app from './_lib/app.js';

// Vercel invokes this single function for all /api/* requests (via vercel.json rewrite).
// Reconstruct the original path so Express routing works.
export default function handler(req, res) {
  if (req.query && req.query.path) {
    const p = Array.isArray(req.query.path) ? req.query.path.join('/') : req.query.path;
    req.url = '/api/' + p;
  }
  return app(req, res);
}
