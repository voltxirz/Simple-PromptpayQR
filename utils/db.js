// utils/db.js
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const IDEM_FILE = path.join(DATA_DIR, 'idem.json');

function ensure() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, JSON.stringify({ orders: [] }, null, 2));
  if (!fs.existsSync(IDEM_FILE)) fs.writeFileSync(IDEM_FILE, JSON.stringify({ keys: [] }, null, 2));
}

function safeReadJSON(file, fallback) {
  ensure();
  try {
    const txt = fs.readFileSync(file, 'utf-8');
    const data = JSON.parse(txt);
    // ถ้าไม่มีโครงสร้างที่ต้องการ ให้คืน fallback
    if (file === ORDERS_FILE) {
      if (!data || typeof data !== 'object' || !Array.isArray(data.orders)) return { orders: [] };
    }
    if (file === IDEM_FILE) {
      if (!data || typeof data !== 'object' || !Array.isArray(data.keys)) return { keys: [] };
    }
    return data;
  } catch (e) {
    // backup ไฟล์ที่เสียไว้ แล้วเขียนใหม่เป็น fallback
    try {
      const bkp = file + '.backup.' + Date.now();
      if (fs.existsSync(file)) fs.renameSync(file, bkp);
    } catch {}
    fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
    return fallback;
  }
}

function readOrders() { return safeReadJSON(ORDERS_FILE, { orders: [] }); }
function writeOrders(db) {
  if (!db || !Array.isArray(db.orders)) db = { orders: [] };
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(db, null, 2));
}

function readIdem() { return safeReadJSON(IDEM_FILE, { keys: [] }); }
function writeIdem(db) {
  if (!db || !Array.isArray(db.keys)) db = { keys: [] };
  fs.writeFileSync(IDEM_FILE, JSON.stringify(db, null, 2));
}

function listOrders() { return readOrders().orders; }
function getOrder(orderId) { return listOrders().find(o => o.orderId === orderId) || null; }

function createOrUpdateOrder(orderId, amount, status = 'PENDING') {
  const db = readOrders();
  if (!Array.isArray(db.orders)) db.orders = []; // กันเหนียว
  const idx = db.orders.findIndex(o => o.orderId === orderId);
  if (idx >= 0) {
    db.orders[idx] = { ...db.orders[idx], amount: amount ?? db.orders[idx].amount, status };
  } else {
    db.orders.push({ orderId, amount: amount ?? null, status, createdAt: new Date().toISOString() });
  }
  writeOrders(db);
  return getOrder(orderId);
}

function setStatus(orderId, status) {
  const db = readOrders();
  if (!Array.isArray(db.orders)) db.orders = [];
  const idx = db.orders.findIndex(o => o.orderId === orderId);
  if (idx < 0) return null;
  db.orders[idx].status = status;
  db.orders[idx].updatedAt = new Date().toISOString();
  writeOrders(db);
  return db.orders[idx];
}

function saveIdem(key) {
  const db = readIdem();
  if (!Array.isArray(db.keys)) db.keys = [];
  if (!db.keys.includes(key)) {
    db.keys.push(key);
    if (db.keys.length > 5000) db.keys = db.keys.slice(-2000);
    writeIdem(db);
  }
}
function seenIdem(key) { return readIdem().keys.includes(key); }

function findPendingOrderByAmountWithin(amount, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  return listOrders().find(o =>
    o.status === 'PENDING' &&
    (o.amount == null || Number(o.amount) === Number(amount)) &&
    now - Date.parse(o.createdAt) <= windowMs
  );
}

module.exports = {
  listOrders, getOrder, createOrUpdateOrder, setStatus,
  saveIdem, seenIdem, findPendingOrderByAmountWithin
};
