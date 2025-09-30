async function verify(imageBuffer, { apiKey }) {
  return {
    ok: true,
    amount: 1.00,
    ref: 'ORD-TEST-0001',
    payer: 'XXX-XXXX',
    bank: 'MOCK',
    txnTime: new Date().toISOString(),
    raw: { note: 'Mock verification. Replace with real provider integration.' }
  };
}
module.exports = { verify };
