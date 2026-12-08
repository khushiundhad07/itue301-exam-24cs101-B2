const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulated SMS: takes 2 seconds, runs in the background
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} - SMS for ${trackingId} to ${email} (${destinationCity})`);
    await delay(2000);
    console.log(`[NOTIFY] done  ${new Date().toISOString()} - SMS sent for ${trackingId}`);
  } catch (err) {
    console.error('[NOTIFY] failed:', err.message); // never crash the server
  }
});
