const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(express.static(path.join(__dirname, 'public')));

// APIs
app.use('/api', require('./routes/payments'));
app.use('/api', require('./routes/verifySlip'));
app.use('/api', require('./routes/orders'));

// Webhooks
app.use('/webhooks', require('./routes/webhooks'));      // ธนาคาร (HMAC)
app.use('/webhooks', require('./routes/smsPayment'));     // iPhone Shortcuts

// Home
app.get('/', (_, res) =>
  res.sendFile(path.join(__dirname, 'public/index.html'))
);

module.exports = app;
