const express = require('express');
const crypto = require('crypto');
const { saveIdem, seenIdem, findPendingOrderByAmountWithin, setStatus, createOrUpdateOrder } = require('../utils/db');
const router = express.Router();
const TOKEN = process.env.SHORTCUTS_TOKEN || 'supersecret123';

function safeNumber(s){ if(s==null) return null; const n=Number(String(s).replace(/[, ]/g,'')); return Number.isFinite(n)?n:null; }
// รองรับข้อความแนว: "ได้รับ +1.00 บาท เข้าพร้อมเพย์ ..."
function parseAmountTHB(raw){
  const m =
    raw.match(/([+\-]?[\d,]+(?:\.\d{1,2})?)\s*บาท/i) ||
    raw.match(/(?:THB)\s*([\d,]+(?:\.\d{1,2})?)/i) ||
    raw.match(/รับ\s*เงิน\s*([\d,]+(?:\.\d{1,2})?)/i);
  return m ? safeNumber(m[1]) : null;
}
function parseDateTimeLoose(raw){
  const d = raw.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})/);
  const t = raw.match(/(\d{1,2}:\d{2})/);
  if (!d && !t) return null;
  return (d?.[1]||'')+' '+(t?.[1]||'');
}

router.post('/sms-payment', (req, res) => {
  try{
    const token = req.get('X-Shortcuts-Token') || '';
    if (token !== TOKEN) return res.status(401).json({ ok:false, error:'bad token' });

    const { bank, amount, currency, txnTime, note, rawSms, smsSender, smsAt, idempotencyKey } = req.body || {};
    if (!rawSms) return res.status(400).json({ ok:false, error:'no rawSms' });

    const idem = idempotencyKey || crypto.createHash('sha256').update(String(rawSms)+'|'+String(smsAt||'')).digest('hex');
    if (seenIdem(idem)) return res.json({ ok:true, dedup:true });

    const parsedAmount = safeNumber(amount) ?? parseAmountTHB(rawSms);
    const parsedTime = txnTime || parseDateTimeLoose(rawSms) || smsAt || null;

    if (parsedAmount == null) { saveIdem(idem); return res.status(202).json({ ok:true, parsed:false, reason:'no amount found' }); }

    const match = findPendingOrderByAmountWithin(parsedAmount, 15*60*1000);
    if (!match) {
      createOrUpdateOrder('SMS-'+Date.now(), parsedAmount, 'REVIEW');
      saveIdem(idem);
      return res.json({ ok:true, matched:false, action:'queued_for_review', amount: parsedAmount, time: parsedTime });
    }

    setStatus(match.orderId, 'PAID');
    saveIdem(idem);
    return res.json({ ok:true, matched:true, orderId: match.orderId, amount: parsedAmount, time: parsedTime, bank: bank||null, sender: smsSender||null });
  }catch(e){
    return res.status(500).json({ ok:false, error:e.message });
  }
});

module.exports = router;
