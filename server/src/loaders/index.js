const express = require('./express');
const Logger = require('./logger');

module.exports = async ({ expressApp }) => {
  Logger.info(`✌️ Connection to database successful`);

  await express({ app: expressApp });
  Logger.info('✌️ Express loaded');

  Logger.info('✅ All modules loaded!');
};
