const express = require('express');

const config = require('./config');
const expressLoader = require('./loaders/express');
const Logger = require('./loaders/logger');

const app = express();

expressLoader({ app });
Logger.info('Express loaded');

if (require.main === module) {
  app
    .listen(config.port, () => {
      Logger.info(`
      ################################################
      🛡️  Server listening on port: ${config.port} 🛡️
      ################################################
    `);
    })
    .on('error', err => {
      Logger.error(err);
      process.exit(1);
    });
}

module.exports = app;
