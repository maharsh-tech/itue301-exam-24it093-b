const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getAllAppointments
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

// Patient & Doctor appointment routes
router.post('/', authGuard, authorize('patient', 'doctor'), validateAppointment, bookAppointment);
router.get('/my', authGuard, authorize('patient', 'doctor'), getMyAppointments);

// Owner cancellation route
router.patch('/:id/cancel', authGuard, cancelAppointment);

// Doctor routes
router.patch('/:id/status', authGuard, authorize('doctor'), updateAppointmentStatus);
router.get('/all', authGuard, authorize('doctor', 'admin'), getAllAppointments);

module.exports = router;
