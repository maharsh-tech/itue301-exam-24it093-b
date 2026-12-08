const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid doctorId: must be a valid MongoDB ObjectId'
    });
  }

  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Date is required'
    });
  }

  const appointmentDate = new Date(date);
  if (isNaN(appointmentDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid date format'
    });
  }

  // Check date is not in the past (comparing midnight UTC/local)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookingDay = new Date(appointmentDate);
  bookingDay.setHours(0, 0, 0, 0);

  if (bookingDay < today) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past'
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot: allowed slots are ${ALLOWED_TIME_SLOTS.join(', ')}`
    });
  }

  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid visitType: must be in-person or video'
    });
  }

  next();
};

module.exports = validateAppointment;
