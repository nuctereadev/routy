import serverless from 'serverless-http';
import app from './_lib/app.js';

// Vercel serverless handler. All /api/* requests land here.
const handler = serverless(app, { basePath: '/api' });

export default async function (req, res) {
  return handler(req, res);
}
