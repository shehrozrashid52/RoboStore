const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const dataDir = path.join(__dirname, 'data');
const ordersFile = path.join(dataDir, 'orders.json');
const messagesFile = path.join(dataDir, 'messages.json');
let pool = null;

function ensureFiles() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(ordersFile)) fs.writeFileSync(ordersFile, '[]');
  if (!fs.existsSync(messagesFile)) fs.writeFileSync(messagesFile, '[]');
}

async function initDb() {
  if (process.env.DATABASE_URL) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false } });
    await pool.query(`CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_id TEXT UNIQUE NOT NULL,
      customer JSONB NOT NULL,
      items JSONB NOT NULL,
      payment TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      delivery INTEGER NOT NULL,
      total INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`);
    await pool.query(`CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`);
    return 'postgres';
  }
  ensureFiles();
  return 'json';
}

async function saveOrder(order) {
  if (pool) {
    await pool.query(
      `INSERT INTO orders (order_id, customer, items, payment, subtotal, delivery, total, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [order.orderId, order.customer, JSON.stringify(order.items), order.payment, order.subtotal, order.delivery, order.total, order.status]
    );
    return order;
  }
  ensureFiles();
  const orders = JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
  orders.unshift(order);
  fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
  return order;
}

async function getOrder(orderId) {
  if (pool) {
    const result = await pool.query(`SELECT * FROM orders WHERE order_id=$1`, [orderId]);
    if (!result.rows[0]) return null;
    const row = result.rows[0];
    return {
      orderId: row.order_id,
      customer: row.customer,
      items: row.items,
      payment: row.payment,
      subtotal: row.subtotal,
      delivery: row.delivery,
      total: row.total,
      status: row.status,
      createdAt: row.created_at
    };
  }
  ensureFiles();
  const orders = JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
  return orders.find(order => order.orderId === orderId) || null;
}

async function saveMessage(type, payload) {
  const message = { type, payload, createdAt: new Date().toISOString() };
  if (pool) {
    await pool.query(`INSERT INTO messages (type, payload) VALUES ($1,$2)`, [type, JSON.stringify(payload)]);
    return message;
  }
  ensureFiles();
  const messages = JSON.parse(fs.readFileSync(messagesFile, 'utf8'));
  messages.unshift(message);
  fs.writeFileSync(messagesFile, JSON.stringify(messages, null, 2));
  return message;
}

module.exports = { initDb, saveOrder, getOrder, saveMessage };
