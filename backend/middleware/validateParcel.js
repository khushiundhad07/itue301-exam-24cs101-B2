// Checks POST /parcels body before any DB call
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    return res.status(400).json({ success: false, message: 'destinationCity is required' });
  }
  if (typeof weightKg !== 'number' || Number.isNaN(weightKg)) {
    return res.status(400).json({ success: false, message: 'weightKg must be a number' });
  }
  if (!['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'serviceType must be standard or express' });
  }
  next();
}

module.exports = validateParcel;
