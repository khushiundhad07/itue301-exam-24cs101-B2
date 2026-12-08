const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

// charge = (50 + 20 x kg), x1.5 for express, rounded to nearest rupee
function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

// SP + timestamp + 4 random digits
function generateTrackingId() {
  return 'SP' + Date.now() + Math.floor(1000 + Math.random() * 9000);
}

// POST /api/v1/parcels  (customer) -> book a parcel
router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  // (a) origin hub must exist and be operational
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) {
    return res.status(400).json({ success: false, message: 'Origin hub not found or not operational' });
  }

  // (b) charge computed on server (client charge ignored), (c) unique trackingId, (d) save + 201
  const parcel = await Parcel.create({
    trackingId: generateTrackingId(),
    customerId: req.user.id,
    originHubId,
    destinationCity,
    weightKg,
    serviceType,
    charge: calculateCharge(weightKg, serviceType),
  });

  // Fire-and-forget: listener runs in background, we do NOT wait for it
  const customer = await Customer.findById(req.user.id);
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  });

  res.status(201).json({ success: true, parcel });
});

// GET /api/v1/parcels/my  (customer) -> my parcels, newest first
router.get('/my', authGuard, authorize('customer'), async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');
  res.json({ success: true, parcels });
});

// PATCH /api/v1/parcels/:id/cancel  (owner only, only when booked)
router.patch('/:id/cancel', authGuard, async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }
  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own parcel' });
  }
  if (parcel.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
  }

  parcel.status = 'cancelled';
  await parcel.save();
  res.json({ success: true, parcel });
});

// PATCH /api/v1/parcels/:id/status  (agent) -> forward one step only
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  const currentIndex = FLOW.indexOf(parcel.status); // -1 if cancelled
  const newIndex = FLOW.indexOf(req.body.status);
  if (currentIndex === -1 || newIndex !== currentIndex + 1) {
    return res.status(400).json({
      success: false,
      message: `Invalid status change from ${parcel.status} to ${req.body.status}`,
    });
  }

  parcel.status = req.body.status;
  await parcel.save();
  res.json({ success: true, parcel });
});

module.exports = router;
