const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();

// POST /api/v1/auth/register  (role is ALWAYS customer)
router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'name, email and password are required' });
  }

  const hashed = await bcrypt.hash(password, 10);
  const customer = await Customer.create({ name, email, password: hashed, phone, role: 'customer' });

  res.status(201).json({
    success: true,
    customer: { id: customer._id, name: customer.name, email: customer.email, role: customer.role },
  });
});

// POST /api/v1/auth/login  -> JWT { id, role }, expires in 1h
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'email and password are required' });
  }

  const customer = await Customer.findOne({ email: email.toLowerCase() }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: customer._id, role: customer.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  res.json({
    success: true,
    token,
    customer: { id: customer._id, name: customer.name, email: customer.email, role: customer.role },
  });
});

module.exports = router;
