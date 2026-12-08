// Presentational only: shows props, never calls the API
const STATUS_COLORS = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return (
    <div className="card">
      <h3>
        {trackingId}
        {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      </h3>
      <p>Destination: {destinationCity}</p>
      <p>Weight: {weightKg} kg</p>
      <p>Service: {serviceType}</p>
      <p>Charge: ₹{charge}</p>
      <p>
        Status: <span className="pill" style={{ background: STATUS_COLORS[status] }}>{status}</span>
      </p>
      {status === 'booked' && <button onClick={() => onCancel(trackingId)}>Cancel</button>}
    </div>
  );
}

export default ParcelCard;
