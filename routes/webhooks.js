const express = require('express');
const { verifyHmacSignature } = require('../utils/hmac');
const { getOrder, setStatus } = require('../utils/db');
const router = express.Router();

router.post('/bank', express.raw({ type: '*/*' }), (req, res) => {
  try {
    const signature = req.get('X-Signature') || '';
    const secret = process.env.BANK_WEBHOOK_SECRET || '';
    if (!secret || !verifyHmacSignature(req.body, signature, secret)) {
      return res.status(400).send('Invalid signature');
    }
    const event = JSON.parse(req.body.toString());
    const { billNumber, amount } = event;
    const order = getOrder(billNumber);
    if (!order) return res.status(404).send('Order not found');
    if (order.amount != null && amount != null && Number(order.amount) !== Number(amount)) {
      return res.status(400).send('Amount mismatch');
    }
    setStatus(billNumber, 'PAID');
    res.sendStatus(200);
  } catch (e) {
    res.status(400).send('Bad payload');
  }
});

module.exports = router;
