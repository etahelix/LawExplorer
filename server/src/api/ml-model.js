const sdk = require('api')('@monster-api/v1.0#jw8b10lmdb3izd');

async function generateResponse(authkey, query) {
  await sdk.auth(authkey);
  const res = await sdk
    .postGenerateLlama27bChat({
      beam_size: 1,
      max_length: 256,
      repetition_penalty: 1.2,
      temp: 0.98,
      top_k: 40,
      top_p: 1,
      prompt: query,
    })
    .catch(err => {
      console.log(err);
    });

  console.log(res);
  return res.data;
}

async function fetchResponse(authkey, processID) {
  return 'hi';
}

module.exports = {
  generateResponse,
  fetchResponse,
};
