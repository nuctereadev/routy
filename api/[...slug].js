import serverless from 'serverless-http';
import app from './_lib/app.js';

// Vercel serverless handler. All /api/* requests land here.
// No basePath: Vercel passes the full original path (/api/...) to Express,
// and our routes are defined with the /api prefix.
const handler = serverless(app);

export default async function (req, res) {
  return handler(req, res);
}
