const mock = require('./providers/mockProvider');
async function verifySlip(imageBuffer) {
  const provider = (process.env.SLIP_PROVIDER || 'mock').toLowerCase();
  const apiKey = process.env.PROVIDER_API_KEY || '';
  switch (provider) {
    case 'mock': return await mock.verify(imageBuffer, { apiKey });
    default: return { ok:false, message:`Unknown provider: ${provider}` };
  }
}
module.exports = { verifySlip };
