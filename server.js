const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const { initDb, saveOrder, getOrder, saveMessage } = require('./db');
const products = require('./public/js/products.data.json');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
let dbMode = 'starting';

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function createTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
  });
}

function money(value) {
  return `PKR ${Number(value || 0).toLocaleString('en-PK')}`;
}

function cleanText(value, max = 250) {
  return String(value || '').trim().slice(0, max);
}

function validateOrder(body) {
  const errors = [];
  if (!Array.isArray(body.items) || body.items.length === 0) errors.push('Cart is empty.');
  if (!body.customer || !cleanText(body.customer.name, 80)) errors.push('Customer name is required.');
  if (!body.customer || !cleanText(body.customer.phone, 30)) errors.push('Phone number is required.');
  if (!body.customer || !cleanText(body.customer.city, 80)) errors.push('City is required.');
  if (!body.customer || !cleanText(body.customer.address, 250)) errors.push('Delivery address is required.');
  return errors;
}

function calculateTotals(items) {
  const verifiedItems = items.map(item => {
    const product = products.find(p => p.id === item.id);
    if (!product) return null;
    const quantity = Math.max(1, Math.min(20, Number(item.quantity || 1)));
    return { id: product.id, name: product.name, price: product.price, image: product.image, quantity };
  }).filter(Boolean);
  const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = subtotal >= 10000 ? 0 : 250;
  return { verifiedItems, subtotal, delivery, total: subtotal + delivery };
}

async function sendMail({ subject, html, to }) {
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'Email credentials are not configured.' };
  await transporter.sendMail({
    from: `RoboStore <${process.env.EMAIL_USER}>`,
    to: to || process.env.OWNER_EMAIL || process.env.EMAIL_USER,
    subject,
    html
  });
  return { sent: true };
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'RoboStore', database: dbMode, time: new Date().toISOString() });
});

app.get('/api/products', (req, res) => {
  res.json(products);
});

app.post('/api/orders', async (req, res) => {
  try {
    const errors = validateOrder(req.body);
    if (errors.length) return res.status(400).json({ ok: false, errors });

    const { verifiedItems, subtotal, delivery, total } = calculateTotals(req.body.items);
    if (!verifiedItems.length) return res.status(400).json({ ok: false, errors: ['No valid products found in cart.'] });

    const orderId = `RS-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;
    const customer = {
      name: cleanText(req.body.customer.name, 80),
      email: cleanText(req.body.customer.email, 120),
      phone: cleanText(req.body.customer.phone, 30),
      city: cleanText(req.body.customer.city, 80),
      address: cleanText(req.body.customer.address, 250),
      notes: cleanText(req.body.customer.notes, 300)
    };
    const order = {
      orderId,
      customer,
      items: verifiedItems,
      payment: cleanText(req.body.payment || 'Cash on Delivery', 60),
      subtotal,
      delivery,
      total,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    await saveOrder(order);

    const rows = verifiedItems.map(item => `<tr><td>${item.name}</td><td>${item.quantity}</td><td>${money(item.price * item.quantity)}</td></tr>`).join('');
    const ownerHtml = `<h2>New RoboStore Order</h2><p><b>Order ID:</b> ${orderId}</p><p><b>Name:</b> ${customer.name}</p><p><b>Phone:</b> ${customer.phone}</p><p><b>Email:</b> ${customer.email || 'Not provided'}</p><p><b>City:</b> ${customer.city}</p><p><b>Address:</b> ${customer.address}</p><p><b>Payment:</b> ${order.payment}</p><table border="1" cellpadding="8" cellspacing="0"><thead><tr><th>Product</th><th>Qty</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><h3>Total: ${money(total)}</h3>`;
    const ownerMail = await sendMail({ subject: `New RoboStore Order ${orderId} - ${money(total)}`, html: ownerHtml });

    let customerMail = { sent: false };
    if (customer.email) {
      const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get('host')}`;
      const html = `<h2>Your RoboStore order is received</h2><p>Hi ${customer.name}, your order <b>${orderId}</b> has been received.</p><p>Total: <b>${money(total)}</b></p><p>Track it here: <a href="${siteUrl}/thank-you.html?order=${orderId}">${siteUrl}/thank-you.html?order=${orderId}</a></p>`;
      customerMail = await sendMail({ to: customer.email, subject: `RoboStore Order Confirmed ${orderId}`, html });
    }

    res.json({ ok: true, orderId, subtotal, delivery, total, ownerMail, customerMail });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get('/api/orders/:orderId', async (req, res) => {
  const order = await getOrder(req.params.orderId);
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found' });
  res.json({ ok: true, order });
});

app.post('/api/contact', async (req, res) => {
  try {
    const payload = {
      name: cleanText(req.body.name, 80),
      email: cleanText(req.body.email, 120),
      message: cleanText(req.body.message, 1000)
    };
    if (!payload.name || !payload.email || !payload.message) return res.status(400).json({ ok: false, error: 'All fields are required.' });
    await saveMessage('contact', payload);
    const mail = await sendMail({ subject: `RoboStore Contact Message - ${payload.name}`, html: `<p><b>Name:</b> ${payload.name}</p><p><b>Email:</b> ${payload.email}</p><p>${payload.message}</p>` });
    res.json({ ok: true, mail });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/product-request', async (req, res) => {
  try {
    const payload = {
      name: cleanText(req.body.name, 80),
      phone: cleanText(req.body.phone, 30),
      product: cleanText(req.body.product, 120),
      details: cleanText(req.body.details, 1000)
    };
    if (!payload.name || !payload.phone || !payload.product) return res.status(400).json({ ok: false, error: 'Name, phone and product are required.' });
    await saveMessage('product-request', payload);
    const mail = await sendMail({ subject: `RoboStore Product Request - ${payload.product}`, html: `<p><b>Name:</b> ${payload.name}</p><p><b>Phone:</b> ${payload.phone}</p><p><b>Product:</b> ${payload.product}</p><p>${payload.details}</p>` });
    res.json({ ok: true, mail });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initDb().then(mode => {
  dbMode = mode;
  app.listen(PORT, () => console.log(`RoboStore running on port ${PORT} with ${dbMode} database`));
}).catch(error => {
  console.error(error);
  process.exit(1);
});

module.exports = app;
