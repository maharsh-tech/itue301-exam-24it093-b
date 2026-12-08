import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const MyAppointmentsPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Required 3 states
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Combined client-side filter states
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_BASE}/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        // 401 check: logout and redirect to /
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Fetch failed');
        }

        const resData = await res.json();
        const list = Array.isArray(resData)
          ? resData
          : resData.data || resData.appointments || [];
        setAppointments(list);
      } catch {
        // Required exact error message on failure
        setError('Unable to load your appointments. Please try again.');
      } finally {
        // Reset loading in finally block
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [token, logout, navigate]);

  // Wire onCancel to PATCH /api/v1/appointments/:id/cancel and update state
  const handleCancel = async (appointmentNo) => {
    try {
      const target = appointments.find(
        (a) => a.appointmentNo === appointmentNo || a._id === appointmentNo
      );
      const cancelId = target?._id || appointmentNo;

      const res = await fetch(`${API_BASE}/appointments/${cancelId}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const resData = await res.json();
      if (!res.ok) {
        alert(resData.message || 'Failed to cancel appointment');
        return;
      }

      const updated = resData.data || resData.appointment;
      // Update that appointment in state from response (no full re-fetch)
      setAppointments((prev) =>
        prev.map((item) =>
          item.appointmentNo === appointmentNo || item._id === cancelId
            ? { ...item, ...(updated || {}), status: 'cancelled' }
            : item
        )
      );
    } catch {
      alert('Unable to cancel appointment. Please check your connection.');
    }
  };

  // Required filter expression:
  // appointments.filter(a => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type))
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter)
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>My Appointments</h2>
          <p className="subtitle">Track and manage your scheduled clinic visits</p>
        </div>
        <Link to="/book" className="btn-primary">
          + Book New Appointment
        </Link>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading your appointments...</p>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="alert alert-error">
          <p>{error}</p>
        </div>
      )}

      {/* Content & Filters */}
      {!loading && !error && (
        <>
          <div className="filter-bar">
            <div className="filter-group">
              <label htmlFor="filterStatus">Status:</label>
              <select
                id="filterStatus"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="booked">booked</option>
                <option value="checked-in">checked-in</option>
                <option value="in-consultation">in-consultation</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="filterType">Visit Type:</label>
              <select
                id="filterType"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="in-person">in-person</option>
                <option value="video">video</option>
              </select>
            </div>

            <div className="filter-count">
              Showing {filteredAppointments.length} of {appointments.length} appointments
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="empty-state">
              <p>No appointments match the selected filters.</p>
              {appointments.length === 0 && (
                <Link to="/book" className="btn-secondary" style={{ marginTop: '0.5rem' }}>
                  Book your first appointment
                </Link>
              )}
            </div>
          ) : (
            <div className="appointments-grid">
              {filteredAppointments.map((appt) => (
                <AppointmentCard
                  key={appt._id || appt.appointmentNo}
                  appointmentNo={appt.appointmentNo}
                  doctorName={appt.doctorId?.name || appt.doctorName || 'Doctor'}
                  date={appt.date}
                  timeSlot={appt.timeSlot}
                  visitType={appt.visitType}
                  status={appt.status}
                  fee={appt.fee}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MyAppointmentsPage;
