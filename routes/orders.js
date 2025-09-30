const express = require('express');
const { listOrders, getOrder } = require('../utils/db');
const router = express.Router();

router.get('/orders', (_, res) => res.json({ ok:true, orders: listOrders() }));
router.get('/orders/:orderId/status', (req, res) => {
  const o = getOrder(req.params.orderId);
  if (!o) return res.status(404).json({ error: 'Order not found' });
  res.json({ orderId: o.orderId, amount: o.amount, status: o.status });
});
router.get('/orders/:orderId', (req, res) => {
  const o = getOrder(req.params.orderId);
  if (!o) return res.status(404).json({ ok:false, error:'Order not found' });
  res.json({ ok:true, order:o });
});

module.exports = router;
