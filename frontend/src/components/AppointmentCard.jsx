import React from 'react';

const statusColorMap = {
  booked: { background: '#dbeafe', color: '#1e40af', borderColor: '#93c5fd' },
  'checked-in': { background: '#ccfbf1', color: '#0f766e', borderColor: '#5eead4' },
  'in-consultation': { background: '#ffedd5', color: '#c2410c', borderColor: '#fdba74' },
  completed: { background: '#dcfce7', color: '#15803d', borderColor: '#86efac' },
  cancelled: { background: '#f3f4f6', color: '#4b5563', borderColor: '#d1d5db' }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const [y, m, d] = dateStr.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const AppointmentCard = ({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) => {
  const badgeStyle = statusColorMap[status] || {
    background: '#f3f4f6',
    color: '#374151',
    borderColor: '#e5e7eb'
  };

  return (
    <div className="appointment-card">
      <div className="card-header">
        <div className="card-header-left">
          <span className="appointment-no">#{appointmentNo}</span>
          {visitType === 'video' && <span className="badge-video">VIDEO</span>}
        </div>
        <span
          className="status-pill"
          style={{
            backgroundColor: badgeStyle.background,
            color: badgeStyle.color,
            border: `1px solid ${badgeStyle.borderColor}`
          }}
        >
          {status}
        </span>
      </div>

      <div className="card-body">
        <div className="card-row">
          <span className="card-label">Doctor:</span>
          <span className="card-value font-medium">{doctorName}</span>
        </div>
        <div className="card-row">
          <span className="card-label">Date:</span>
          <span className="card-value">{formatDate(date)}</span>
        </div>
        <div className="card-row">
          <span className="card-label">Time Slot:</span>
          <span className="card-value">{timeSlot}</span>
        </div>
        <div className="card-row">
          <span className="card-label">Visit Type:</span>
          <span className="card-value capitalize">{visitType}</span>
        </div>
        <div className="card-row">
          <span className="card-label">Fee:</span>
          <span className="card-value fee-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-footer">
          <button
            onClick={() => onCancel && onCancel(appointmentNo)}
            className="btn-cancel"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default AppointmentCard;
