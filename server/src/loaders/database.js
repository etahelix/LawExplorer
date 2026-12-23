const config = require('../config');

module.exports = async () => {
  return {
    supabaseUrl: config.supabaseUrl,
  };
};
