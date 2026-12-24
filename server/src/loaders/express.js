const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const config = require('../config');
const routes = require('../api');

module.exports = ({ app }) => {
  /**
   * Health Check endpoints
   */
  app.get('/healthcheck', (req, res) => {
    const healthcheck = {
      uptime: process.uptime(),
      message: 'OK',
      timestamp: Date.now(),
    };
    try {
      return res.json(healthcheck);
    } catch (e) {
      return res.status(503).send();
    }
  });

  // It shows the real origin IP in the heroku or Cloudwatch logs
  app.enable('trust proxy');

  // Middleware that helps secure app by setting headers
  app.use(helmet());

  // Enable Cross Origin Resource Sharing (explicitly including production Vercel domain)
  const configuredOrigins = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = new Set([
    'https://lawexplorer-ochre.vercel.app',
    'https://www.lawexplorer-ochre.vercel.app',
    'https://lawexplorer-git-main-etahelix.vercel.app',
    'http://localhost:3000',
    ...configuredOrigins,
  ]);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.vercel.app') || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    }),
  );

  // Middleware that transforms the raw string of req.body into json
  app.use(bodyParser.json());

  // Load API routes
  app.use(config.api.prefix, routes());
};
