const { Router } = require('express');
const { fetchResponse, generateResponse } = require('./ml-model');

function delay(milliseconds) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve();
    }, milliseconds);
  });
}

module.exports = () => {
  const app = Router();

  app.post('/generate', async (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const body = req.body.msg;

    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    if (!body) {
      return res.status(400).json({ message: 'No body provided' });
    }
    const { process_id } = await generateResponse(token, body);
    await delay(3000);
    const response = await fetchResponse(token, process_id);
    return res.json({ message: response });
  });

  return app;
};
