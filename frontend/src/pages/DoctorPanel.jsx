import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed'
};

const DoctorPanel = () => {
  const { token, role } = useAuth();

  // If role is neither doctor nor admin, redirect to /my-appointments
  if (role !== 'doctor' && role !== 'admin') {
    return <Navigate to="/my-appointments" replace />;
  }

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch all appointments for doctor view
      const apptRes = await fetch(`${API_BASE}/appointments/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (apptRes.ok) {
        const apptData = await apptRes.json();
        setAppointments(apptData.data || []);
      }

      // Fetch doctors to allow toggling availability
      const docRes = await fetch(`${API_BASE}/doctors`);
      if (docRes.ok) {
        const docData = await docRes.json();
        setDoctors(Array.isArray(docData) ? docData : docData.data || []);
      }
    } catch {
      setError('Failed to load doctor dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Status progression: PATCH /api/v1/appointments/:id/status
  const handleAdvanceStatus = async (apptId, currentStatus) => {
    const nextStatus = NEXT_STATUS[currentStatus];
    if (!nextStatus) return;

    try {
      const res = await fetch(`${API_BASE}/appointments/${apptId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Status update failed');
        return;
      }

      setActionMsg(`Appointment status advanced to "${nextStatus}"`);
      // Update state without full refetch
      setAppointments((prev) =>
        prev.map((a) => (a._id === apptId ? { ...a, status: nextStatus } : a))
      );
    } catch {
      alert('Error advancing status.');
    }
  };

  // Availability toggle: PATCH /api/v1/doctors/:id
  const handleToggleAvailability = async (doctorId, currentAvailability) => {
    try {
      const res = await fetch(`${API_BASE}/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isAvailable: !currentAvailability })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Availability toggle failed');
        return;
      }

      setActionMsg(`Doctor availability updated successfully`);
      setDoctors((prev) =>
        prev.map((d) =>
          d._id === doctorId ? { ...d, isAvailable: !currentAvailability } : d
        )
      );
    } catch {
      alert('Error updating doctor availability.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Doctor Control Panel</h2>
          <p className="subtitle">
            Manage patient visit progression and toggle clinic availability
          </p>
        </div>
      </div>

      {actionMsg && <div className="alert alert-success">{actionMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Doctor Availability Section */}
      <section className="panel-section">
        <h3>Doctor Availability Management</h3>
        <p className="section-note">
          Toggling availability immediately invalidates server-side in-memory cache.
        </p>
        <div className="doctor-cards-grid">
          {doctors.map((doc) => (
            <div key={doc._id} className="doctor-card-item">
              <div className="doctor-info-col">
                <strong>Dr. {doc.name}</strong>
                <span className="spec-tag">{doc.specialization}</span>
                <span className="fee-tag">Fee: ₹{doc.consultationFee}</span>
              </div>
              <div className="doctor-action-col">
                <span
                  className={`status-pill ${
                    doc.isAvailable ? 'pill-available' : 'pill-unavailable'
                  }`}
                >
                  {doc.isAvailable ? 'Available' : 'Unavailable'}
                </span>
                <button
                  onClick={() => handleToggleAvailability(doc._id, doc.isAvailable)}
                  className="btn-secondary btn-sm"
                >
                  Toggle Availability
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Appointments Management Section */}
      <section className="panel-section" style={{ marginTop: '2rem' }}>
        <h3>Patient Appointments Progression</h3>
        {loading ? (
          <div className="loading-state">Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">No appointments recorded yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const nextStatus = NEXT_STATUS[appt.status];
                  return (
                    <tr key={appt._id}>
                      <td><strong>#{appt.appointmentNo}</strong></td>
                      <td>{appt.patientId?.name || appt.patientId?.email || 'Patient'}</td>
                      <td>Dr. {appt.doctorId?.name || 'Assigned'}</td>
                      <td>
                        {new Date(appt.date).toLocaleDateString('en-GB')} {appt.timeSlot}
                      </td>
                      <td>
                        <span className="capitalize">{appt.visitType}</span>
                        {appt.visitType === 'video' && ' (VIDEO)'}
                      </td>
                      <td>
                        <span className={`status-pill pill-${appt.status}`}>
                          {appt.status}
                        </span>
                      </td>
                      <td>
                        {nextStatus ? (
                          <button
                            onClick={() => handleAdvanceStatus(appt._id, appt.status)}
                            className="btn-primary btn-sm"
                          >
                            Advance to &quot;{nextStatus}&quot;
                          </button>
                        ) : (
                          <span className="text-muted">
                            {appt.status === 'completed'
                              ? 'Visit Finished'
                              : 'Cancelled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default DoctorPanel;
