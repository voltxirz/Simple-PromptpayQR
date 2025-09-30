const express = require('express');
const multer = require('multer');
const { verifySlip } = require('../services/slipVerifier');
const { getOrder, setStatus } = require('../utils/db');
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 6 * 1024 * 1024 } });

router.post('/verify-slip', upload.single('slip'), async (req, res) => {
  try {
    const { orderId } = req.query;
    if (!req.file) return res.status(400).json({ ok:false, message:'No slip file' });
    if (!orderId) return res.status(400).json({ ok:false, message:'orderId is required' });

    const order = getOrder(orderId);
    if (!order) return res.status(404).json({ ok:false, message:'Order not found' });

    const result = await verifySlip(req.file.buffer);
    if (result.ok) {
      if (order.amount != null && result.amount != null && Number(order.amount) !== Number(result.amount)) {
        return res.status(400).json({ ok:false, message:'Amount mismatch', orderAmount: order.amount, slipAmount: result.amount });
      }
      setStatus(orderId, 'PAID');
    }
    return res.json({ ...result, status: 'PAID' });
  } catch (e) {
    res.status(500).json({ ok:false, message:e.message });
  }
});

module.exports = router;
