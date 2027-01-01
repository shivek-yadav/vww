/**
 * Root CommonJS bootstrap for hosting platforms (such as Hostinger) configured with `index.js`.
 * Dynamically loads the ESM application entry under `server/src/server.js`.
 */
import('./server/src/server.js').catch((err) => {
  console.error('Failed to start Vijay Woollen Work server:', err);
  process.exit(1);
});
