const express = require('express');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

// POST /api/v1/parcels  (customer) -> book a parcel
router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  const parcel = await Parcel.create({
    trackingId: 'SP' + Date.now(),
    customerId: req.user.id,
    originHubId,
    destinationCity,
    weightKg,
    serviceType,
  });

  res.status(201).json({ success: true, parcel });
});

// GET /api/v1/parcels/my  (customer) -> my parcels
router.get('/my', authGuard, authorize('customer'), async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id });
  res.json({ success: true, parcels });
});

// PATCH /api/v1/parcels/:id/cancel  (owner only)
router.patch('/:id/cancel', authGuard, async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }
  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own parcel' });
  }

  parcel.status = 'cancelled';
  await parcel.save();
  res.json({ success: true, parcel });
});

// PATCH /api/v1/parcels/:id/status  (agent) -> move to next status
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  parcel.status = req.body.status;
  await parcel.save();
  res.json({ success: true, parcel });
});

module.exports = router;
