function tlv(tag, value) {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}
function crc16ccitt(ascii) {
  let crc = 0xFFFF;
  for (let i = 0; i < ascii.length; i++) {
    crc ^= ascii.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function normalizeMobileTH(mobile) {
  const m = mobile.replace(/[^0-9]/g, '');
  if (/^0\d{9}$/.test(m)) return `0066${m.slice(1)}`;
  if (/^66\d{9}$/.test(m)) return `00${m}`;
  if (/^0066\d{9}$/.test(m)) return m;
  throw new Error('Invalid Thai mobile format');
}
function buildPromptPayEMV({ amount, billNumber, mobile, taxId, ewallet, merchantName, merchantCity }) {
  const AID = 'A000000677010111';
  let sub = tlv('00', AID);
  if (mobile) sub += tlv('01', normalizeMobileTH(mobile));
  if (taxId)  sub += tlv('02', taxId);
  if (ewallet) sub += tlv('03', ewallet);
  const mai = tlv('29', sub); // IMPORTANT: 29

  const p00 = tlv('00', '01');
  const p01 = tlv('01', amount ? '12' : '11');
  const p52 = tlv('52', '0000');
  const p53 = tlv('53', '764');
  const p54 = amount ? tlv('54', Number(amount).toFixed(2)) : '';
  const p58 = tlv('58', 'TH');
  const p59 = tlv('59', (merchantName||'MERCHANT').slice(0,25));
  const p60 = tlv('60', (merchantCity||'BANGKOK').slice(0,15));

  let addl = '';
  if (billNumber) {
    const safe = String(billNumber).replace(/[^A-Za-z0-9-_]/g, '').slice(0,25);
    if (safe) addl += tlv('01', safe);
  }
  const p62 = addl ? tlv('62', addl) : '';
  let payload = p00 + p01 + mai + p52 + p53 + p54 + p58 + p59 + p60 + p62 + '6304';
  const crc = crc16ccitt(payload);
  return payload + crc;
}
module.exports = { tlv, crc16ccitt, normalizeMobileTH, buildPromptPayEMV };
