import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30'
];

const BookAppointmentPage = () => {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successApptNo, setSuccessApptNo] = useState('');
  const [slotStatus, setSlotStatus] = useState({ checking: false, available: null, message: '' });

  // Fetch doctors list on mount
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API_BASE}/doctors`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.doctors || data.data || []);
        setDoctors(list);
        if (list.length > 0 && !doctorId) {
          // Default to first available doctor if exists
          const available = list.find((d) => d.isAvailable !== false) || list[0];
          setDoctorId(available._id);
        }
      } catch {
        setError('Failed to load doctors list. Please check your connection.');
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  // Real-time slot availability check when doctor, date, and slot are chosen
  useEffect(() => {
    if (!doctorId || !date || !timeSlot) {
      setSlotStatus({ checking: false, available: null, message: '' });
      return;
    }

    let active = true;
    const verifySlot = async () => {
      setSlotStatus({ checking: true, available: null, message: '' });
      try {
        const res = await fetch(
          `${API_BASE}/appointments/check-slot?doctorId=${doctorId}&date=${date}&timeSlot=${timeSlot}`
        );
        const data = await res.json();
        if (active) {
          setSlotStatus({
            checking: false,
            available: data.available,
            message: data.message
          });
        }
      } catch {
        if (active) setSlotStatus({ checking: false, available: null, message: '' });
      }
    };

    verifySlot();
    return () => {
      active = false;
    };
  }, [doctorId, date, timeSlot]);

  // CRITICAL REQUIREMENT: Derived during render, NOT in separate state
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const baseFee = selectedDoctor ? selectedDoctor.consultationFee : 0;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(baseFee * 0.8)
      : baseFee
    : 0;

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessApptNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Booking failed');
      }

      const bookedNo =
        data.appointment?.appointmentNo ||
        data.appointmentNo ||
        data.data?.appointmentNo ||
        'Confirmed';

      setSuccessApptNo(bookedNo);
      // Reset form
      setDate('');
      setTimeSlot('');
    } catch (err) {
      setError(err.message || 'Failed to book appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Book a Clinic Appointment</h2>
        <p className="subtitle">
          Select your doctor, preferred date, and time slot.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {successApptNo && (
          <div className="alert alert-success">
            <strong>Appointment Booked Successfully!</strong>
            <p>
              Your appointment number is: <strong>#{successApptNo}</strong>
            </p>
            <div style={{ marginTop: '0.75rem' }}>
              <Link to="/my-appointments" className="btn-secondary">
                View in My Appointments
              </Link>
            </div>
          </div>
        )}

        {loadingDoctors ? (
          <div className="loading-state">Loading doctor profiles...</div>
        ) : (
          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label htmlFor="doctorSelect">Select Doctor</label>
              <select
                id="doctorSelect"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="" disabled>-- Choose a Doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name?.startsWith('Dr') ? doc.name : `Dr. ${doc.name}`} — {doc.specialization} (₹{doc.consultationFee})
                  </option>
                ))}
              </select>
            </div>

            {selectedDoctor && selectedDoctor.isAvailable === false && (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                {selectedDoctor.name?.startsWith('Dr') ? selectedDoctor.name : `Dr. ${selectedDoctor.name}`} is currently off-duty. Please select another practitioner or choose an alternate time.
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="apptDate">Date</label>
                <input
                  id="apptDate"
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  <option value="" disabled>-- Choose a Time Slot --</option>
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {slotStatus.checking && (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                Checking slot availability...
              </div>
            )}
            {slotStatus.available === false && (
              <div className="alert alert-error" style={{ margin: '4px 0 0 0' }}>
                ⚠️ Slot is already booked for this doctor on this date. Please choose another time slot.
              </div>
            )}
            {slotStatus.available === true && (
              <div style={{ fontSize: '0.82rem', color: '#16a34a', fontWeight: 600 }}>
                ✓ Selected slot is available for booking.
              </div>
            )}

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                required
              >
                <option value="in-person">In-Person (Full Fee)</option>
                <option value="video">Video Visit (20% Discount)</option>
              </select>
            </div>

            {/* Derived live fee calculation */}
            <div className="fee-display-card">
              <span className="fee-label">Payable fee:</span>
              <span className="fee-amount">₹{payableFee}</span>
              {visitType === 'video' && baseFee > 0 && (
                <span className="fee-discount-tag">20% off for video consultation</span>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !doctorId || (selectedDoctor && selectedDoctor.isAvailable === false)}
              className="btn-primary w-full"
            >
              {selectedDoctor && selectedDoctor.isAvailable === false
                ? 'Doctor Currently Off-Duty'
                : submitting
                ? 'Confirming Booking...'
                : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default BookAppointmentPage;
