// Vercel Serverless Function entry point.
// Exporting the Express app directly lets Vercel invoke it as a (req, res) handler.
import app from './_lib/app.js';
export default app;