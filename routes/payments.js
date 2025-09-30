const express = require('express');
const QRCode = require('qrcode');
const { buildPromptPayEMV } = require('../utils/promptpay');
const { createOrUpdateOrder } = require('../utils/db');
const router = express.Router();

router.get('/qr', async (req, res) => {
  try {
    const { amount, orderId } = req.query;
    if (!orderId) return res.status(400).json({ error: 'orderId required' });

    const mobile = process.env.PROMPTPAY_MOBILE || '';
    const taxId = process.env.PROMPTPAY_TAXID || '';
    const ewallet = process.env.PROMPTPAY_EWALLET || '';
    if (!mobile && !taxId && !ewallet) {
      return res.status(400).json({ error: 'Please set PromptPay target in .env' });
    }

    const amtNum = amount ? Number(amount) : undefined;
    createOrUpdateOrder(orderId, amtNum, 'PENDING');

    const emv = buildPromptPayEMV({
      amount: amtNum,
      billNumber: orderId,
      mobile: mobile || undefined,
      taxId: taxId || undefined,
      ewallet: ewallet || undefined,
      merchantName: process.env.MERCHANT_NAME,
      merchantCity: process.env.MERCHANT_CITY,
    });

    const qrcodeDataUrl = await QRCode.toDataURL(emv, { errorCorrectionLevel: 'H', margin: 1, scale: 8 });
    res.json({ emv, qrcodeDataUrl });
  } catch (e) {
    console.error("QR ERROR:", e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
