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

  // If role is neither doctor nor admin, redirect to /my-appointments
  if (role !== 'doctor' && role !== 'admin') {
    return <Navigate to="/my-appointments" replace />;
  }

  const isAdmin = role === 'admin';
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Backend scopes appointments: doctor gets only their own; admin gets all
      const apptRes = await fetch(`${API_BASE}/appointments/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (apptRes.ok) {
        const apptData = await apptRes.json();
        setAppointments(apptData.data || []);
      }

      // Fetch doctors list
      const docRes = await fetch(`${API_BASE}/doctors`);
      if (docRes.ok) {
        const docData = await docRes.json();
        setDoctors(Array.isArray(docData) ? docData : docData.data || []);
      }
    } catch {
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Find this doctor's own record
  const myDoctor = doctors.find(
    (d) => (d.userId && d.userId === user?.id) || d.name === user?.name
  );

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

  // Admin metrics
  const totalVisits = appointments.length;
  const bookedVisits = appointments.filter((a) => a.status === 'booked').length;
  const inProgressVisits = appointments.filter(
    (a) => a.status === 'checked-in' || a.status === 'in-consultation'
  ).length;
  const completedVisits = appointments.filter((a) => a.status === 'completed').length;
  const availableDoctors = doctors.filter((d) => d.isAvailable).length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>{isAdmin ? 'Clinic Admin Management Dashboard' : `Doctor Panel — ${user?.name || 'Practitioner'}`}</h2>
          <p className="subtitle">
            {isAdmin
              ? 'Clinic-wide operational overview, doctor rostering, and patient appointments'
              : 'Manage your assigned patient visits and toggle your personal clinic availability'}
          </p>
        </div>
      </div>

      {actionMsg && <div className="alert alert-success">{actionMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Admin Clinic Statistics Overview */}
      {isAdmin && (
        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Appointments</span>
            <span className="stat-value">{totalVisits}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Booked</span>
            <span className="stat-value text-blue">{bookedVisits}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">In Consultation</span>
            <span className="stat-value text-orange">{inProgressVisits}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed</span>
            <span className="stat-value text-green">{completedVisits}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Active Doctors</span>
            <span className="stat-value">{availableDoctors} / {doctors.length}</span>
          </div>
        </section>
      )}

      {/* Doctor Availability Section */}
      <section className="panel-section">
        <h3>{isAdmin ? 'Clinic Doctors Availability' : 'Your Availability & Consultation Fee'}</h3>
        <p className="section-note">
          {isAdmin
            ? 'Manage active doctors. Toggling availability automatically invalidates cache.'
            : 'Toggle your clinic booking status. When unavailable, patients cannot book new slots.'}
        </p>

        <div className="doctor-cards-grid">
          {/* For doctor: show ONLY their own profile; For admin: show all doctors */}
          {(isAdmin ? doctors : myDoctor ? [myDoctor] : doctors.slice(0, 1)).map((doc) => (
            <div key={doc._id} className="doctor-card-item">
              <div className="doctor-info-col">
                <strong>{doc.name?.startsWith('Dr') ? doc.name : `Dr. ${doc.name}`}</strong>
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
      <section className="panel-section" style={{ marginTop: '24px' }}>
        <h3>{isAdmin ? 'All Patient Appointments' : 'Your Assigned Patient Visits'}</h3>
        <p className="section-note">
          {isAdmin
            ? 'Full clinic register across all practitioners'
            : 'Patient visits assigned directly to your schedule'}
        </p>

        {loading ? (
          <div className="loading-state">Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">No appointments found.</div>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Patient</th>
                  {isAdmin && <th>Doctor</th>}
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
                      {isAdmin && <td>{appt.doctorId?.name ? (appt.doctorId.name.startsWith('Dr') ? appt.doctorId.name : `Dr. ${appt.doctorId.name}`) : 'Assigned'}</td>}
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
