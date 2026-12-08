import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const API_URL = import.meta.env.VITE_API_URL;
const STATUSES = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

function MyParcelsPage() {
  const [parcels, setParcels] = useState([]); // full array, never filtered in state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadParcels() {
      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!res.ok) throw new Error('Request failed');
        const data = await res.json();
        setParcels(data.parcels);
      } catch {
        setError('Unable to load your parcels. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    loadParcels();
  }, [token]);

  async function handleCancel(trackingId) {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    const res = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      logout();
      navigate('/');
      return;
    }
    const data = await res.json();
    if (!res.ok) {
      alert(data.message);
      return;
    }
    // Update only this parcel from the response (no re-fetch)
    setParcels((prev) => prev.map((p) => (p._id === data.parcel._id ? data.parcel : p)));
  }

  // Filter at render time, no new API request
  const visibleParcels = filter === 'All' ? parcels : parcels.filter((p) => p.status === filter);

  if (loading) return <p>Loading your parcels...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="parcels-page">
      <h2>My Parcels</h2>
      <label>
        Filter by status:{' '}
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      {visibleParcels.length === 0 && <p>No parcels found.</p>}
      {visibleParcels.map((p) => (
        <ParcelCard
          key={p._id}
          trackingId={p.trackingId}
          destinationCity={p.destinationCity}
          weightKg={p.weightKg}
          serviceType={p.serviceType}
          status={p.status}
          charge={p.charge}
          onCancel={handleCancel}
        />
      ))}
    </div>
  );
}

export default MyParcelsPage;
