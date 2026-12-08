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
  const { user, token, role } = useAuth();

  // Task 2: If the logged-in role is not doctor, redirect to /my-appointments
  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const [appointments, setAppointments] = useState([]);
  const [myDoctor, setMyDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Backend automatically scopes to this doctor's assigned appointments
      const apptRes = await fetch(`${API_BASE}/appointments/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (apptRes.ok) {
        const apptData = await apptRes.json();
        setAppointments(apptData.data || []);
      }

      // Fetch doctors to get this doctor's own profile and availability
      const docRes = await fetch(`${API_BASE}/doctors`);
      if (docRes.ok) {
        const docData = await docRes.json();
        const docList = Array.isArray(docData) ? docData : docData.data || [];
        const found = docList.find(
          (d) => (d.userId && d.userId === user?.id) || d.name === user?.name
        ) || docList[0];
        setMyDoctor(found);
      }
    } catch {
      setError('Failed to load doctor dashboard data. Please try again.');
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

      setActionMsg(`Patient visit status moved to "${nextStatus}"`);
      setAppointments((prev) =>
        prev.map((a) => (a._id === apptId ? { ...a, status: nextStatus } : a))
      );
    } catch {
      alert('Error updating patient status.');
    }
  };

  // Availability toggle for this doctor: PATCH /api/v1/doctors/:id
  const handleToggleAvailability = async () => {
    if (!myDoctor) return;
    const newStatus = !myDoctor.isAvailable;

    try {
      const res = await fetch(`${API_BASE}/doctors/${myDoctor._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isAvailable: newStatus })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Availability update failed');
        return;
      }

      setActionMsg(`Your clinic status updated to ${newStatus ? 'Available' : 'Unavailable'}`);
      setMyDoctor((prev) => ({ ...prev, isAvailable: newStatus }));
    } catch {
      alert('Error updating availability.');
    }
  };

  const doctorDisplayName = myDoctor?.name?.startsWith('Dr')
    ? myDoctor.name
    : `Dr. ${myDoctor?.name || user?.name || 'Doctor'}`;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>Doctor Control Panel — {doctorDisplayName}</h2>
          <p className="subtitle">
            Manage your assigned patient visits and toggle your personal clinic availability
          </p>
        </div>
      </div>

      {actionMsg && <div className="alert alert-success">{actionMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Doctor's Own Profile & Availability */}
      {myDoctor && (
        <section className="panel-section">
          <h3>Your Profile & Practice Availability</h3>
          <p className="section-note">
            Toggling your status invalidates the public doctor roster cache. When unavailable, patients cannot book new appointments.
          </p>
          <div className="doctor-cards-grid">
            <div className="doctor-card-item">
              <div className="doctor-info-col">
                <strong>{doctorDisplayName}</strong>
                <span className="spec-tag">{myDoctor.specialization}</span>
                <span className="fee-tag">Consultation Fee: ₹{myDoctor.consultationFee}</span>
              </div>
              <div className="doctor-action-col">
                <span
                  className={`status-pill ${
                    myDoctor.isAvailable ? 'pill-available' : 'pill-unavailable'
                  }`}
                >
                  {myDoctor.isAvailable ? 'Available for Visits' : 'Currently Off-Duty'}
                </span>
                <button
                  onClick={handleToggleAvailability}
                  className="btn-secondary btn-sm"
                >
                  Toggle Availability
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Doctor's Assigned Appointments */}
      <section className="panel-section" style={{ marginTop: '24px' }}>
        <h3>Your Scheduled Patient Appointments</h3>
        <p className="section-note">Patients assigned directly to your consultation register</p>

        {loading ? (
          <div className="loading-state">Loading your patient appointments...</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">No patient appointments currently scheduled for you.</div>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Patient</th>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Fee</th>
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
                      <td>
                        <div><strong>{appt.patientId?.name || 'Patient'}</strong></div>
                        <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                          {appt.patientId?.phone || appt.patientId?.email}
                        </span>
                      </td>
                      <td>
                        {new Date(appt.date).toLocaleDateString('en-GB')} {appt.timeSlot}
                      </td>
                      <td>
                        <span className="capitalize">{appt.visitType}</span>
                        {appt.visitType === 'video' && ' (VIDEO)'}
                      </td>
                      <td>₹{appt.fee}</td>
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
                          <span className="text-muted" style={{ fontSize: '0.82rem' }}>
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
