const express = require('express');
const NodeCache = require('node-cache');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// In-memory cache, 60 second TTL
const cache = new NodeCache({ stdTTL: 60 });
const HUBS_KEY = 'hubs:all';

// GET /api/v1/hubs  (public, cached)
router.get('/', async (req, res) => {
  const cached = cache.get(HUBS_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json({ success: true, hubs: cached });
  }

  const hubs = await Hub.find().lean();
  cache.set(HUBS_KEY, hubs);
  res.set('X-Cache', 'MISS');
  res.json({ success: true, hubs });
});

// PATCH /api/v1/hubs/:id  (agent) -> toggle isOperational
router.patch('/:id', authGuard, authorize('agent'), async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found' });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();
  cache.del(HUBS_KEY); // invalidate so the next GET is a MISS with fresh data
  res.json({ success: true, hub });
});

module.exports = router;
