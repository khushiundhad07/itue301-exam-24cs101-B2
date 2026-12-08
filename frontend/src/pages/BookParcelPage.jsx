import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { token } = useAuth();

  // Load hubs for the dropdown (public endpoint)
  useEffect(() => {
    fetch(`${API_URL}/api/v1/hubs`)
      .then((res) => res.json())
      .then((data) => setHubs(data.hubs || []))
      .catch(() => setHubs([]));
  }, []);

  // Derived during render (NOT stored in state)
  const weight = parseFloat(weightKg) || 0;
  const estimate = weight > 0 ? Math.round((50 + 20 * weight) * (serviceType === 'express' ? 1.5 : 1)) : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ originHubId, destinationCity, weightKg: Number(weightKg), serviceType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message);
        return;
      }
      setMessage(`Parcel booked! Tracking ID: ${data.parcel.trackingId}`);
    } catch {
      setError('Server not reachable');
    }
  }

  return (
    <div>
      <h2>Book a Parcel</h2>
      <form onSubmit={handleSubmit} className="form">
        <select value={originHubId} onChange={(e) => setOriginHubId(e.target.value)} required>
          <option value="">-- Select origin hub --</option>
          {hubs.map((hub) => (
            <option key={hub._id} value={hub._id}>
              {hub.name} ({hub.city}){!hub.isOperational && ' - not operational'}
            </option>
          ))}
        </select>
        <input placeholder="Destination city" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} required />
        <input type="number" step="0.1" min="0.1" max="30" placeholder="Weight (kg)" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
        <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
          <option value="standard">Standard</option>
          <option value="express">Express</option>
        </select>
        <p className="estimate">Estimated charge: ₹{estimate}</p>
        <button type="submit">Book Parcel</button>
      </form>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default BookParcelPage;
