const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getAllAppointments,
  checkSlotAvailability
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

// Public slot availability check
router.get('/check-slot', checkSlotAvailability);

// Appointment routes (patient, doctor, admin)
router.post('/', authGuard, authorize('patient', 'doctor', 'admin'), validateAppointment, bookAppointment);
router.get('/my', authGuard, authorize('patient', 'doctor', 'admin'), getMyAppointments);

// Owner cancellation route
router.patch('/:id/cancel', authGuard, cancelAppointment);

// Doctor & Admin routes
router.patch('/:id/status', authGuard, authorize('doctor', 'admin'), updateAppointmentStatus);
router.get('/all', authGuard, authorize('doctor', 'admin'), getAllAppointments);

module.exports = router;
