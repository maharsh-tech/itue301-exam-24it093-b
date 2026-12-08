const express = require('express');
const router = express.Router();
const { getDoctors, updateDoctorAvailability } = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

router.get('/', getDoctors);
router.patch('/:id', authGuard, authorize('doctor', 'admin'), updateDoctorAvailability);

module.exports = router;
