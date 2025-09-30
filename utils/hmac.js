const crypto = require('crypto');
function verifyHmacSignature(rawBody, signature, secret) {
  const mac = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return mac === signature;
}
module.exports = { verifyHmacSignature };
