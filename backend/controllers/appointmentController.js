const mongoose = require('mongoose');
const { Appointment } = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');

// POST /api/v1/appointments (Patient only)
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

    // Check doctor existence and availability
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is not available or does not exist'
      });
    }

    // Normalize date to UTC midnight for consistent daily comparison
    const bookingDate = new Date(date);
    bookingDate.setUTCHours(0, 0, 0, 0);

    // Check for clash with existing non-cancelled appointment
    const clash = await Appointment.findOne({
      doctorId,
      date: bookingDate,
      timeSlot,
      status: { $ne: 'cancelled' }
    });

    if (clash) {
      return res.status(409).json({
        success: false,
        message: `Doctor is already booked on this date at ${timeSlot}. Please choose a different slot.`
      });
    }

    // Compute fee on the server using scenario rule (ignore fee from client)
    // Rule: fee = doctor's consultationFee, or 80% of it for video visit (rounded to nearest rupee)
    let fee = doctor.consultationFee;
    if (visitType === 'video') {
      fee = Math.round(doctor.consultationFee * 0.8);
    }

    // Generate unique appointment number
    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: bookingDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked'
    });

    // Asynchronously emit event for SMS reminder (API responds without waiting)
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: bookingDate.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot
    });

    // Populate doctor info for client response
    const populatedAppointment = await Appointment.findById(appointment._id).populate(
      'doctorId',
      'name specialization consultationFee'
    );

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: populatedAppointment
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/appointments/my (Patient, Doctor, or Admin)
const getMyAppointments = async (req, res, next) => {
  try {
    let filter = { patientId: req.user.id };
    if (req.user.role === 'admin') {
      filter = {}; // Admin sees all appointments across clinic
    } else if (req.user.role === 'doctor') {
      const user = await User.findById(req.user.id);
      const doctor = user
        ? await Doctor.findOne({ $or: [{ userId: req.user.id }, { name: user.name }] })
        : null;
      filter = doctor
        ? { $or: [{ patientId: req.user.id }, { doctorId: doctor._id }] }
        : { patientId: req.user.id };
    }

    const appointments = await Appointment.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization consultationFee');

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/appointments/:id/cancel (Owner, assigned Doctor, or Admin)
const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.isValidObjectId(id) ? { _id: id } : { appointmentNo: id };
    const appointment = await Appointment.findOne(query).populate('doctorId', 'name specialization');
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Verify ownership or authorization
    const isOwner = appointment.patientId.toString() === req.user.id;
    const isDoctor = req.user.role === 'doctor';
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isDoctor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to cancel this appointment'
      });
    }

    // Allowed only when status is 'booked'
    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment: current status is ${appointment.status}. Only booked appointments can be cancelled.`
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/appointments/:id/status (Doctor only - move forward only)
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status: requestedStatus } = req.body;

    const appointment = await Appointment.findById(id).populate('doctorId', 'name specialization');
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Verify assigned doctor authorization (admins can advance any)
    if (req.user.role === 'doctor') {
      const user = await User.findById(req.user.id);
      const myDoctor = user
        ? await Doctor.findOne({ $or: [{ userId: req.user.id }, { name: user.name }] })
        : null;
      if (myDoctor && appointment.doctorId._id.toString() !== myDoctor._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You can only update appointments assigned to you'
        });
      }
    }

    // Forward progression rule: booked -> checked-in -> in-consultation -> completed
    const allowedTransitions = {
      'booked': 'checked-in',
      'checked-in': 'in-consultation',
      'in-consultation': 'completed'
    };

    const nextAllowed = allowedTransitions[appointment.status];
    if (!nextAllowed) {
      return res.status(400).json({
        success: false,
        message: `Appointment is in '${appointment.status}' state and cannot be progressed further`
      });
    }

    if (requestedStatus && requestedStatus !== nextAllowed) {
      return res.status(400).json({
        success: false,
        message: `Invalid status progression: from '${appointment.status}', next allowed status is only '${nextAllowed}'`
      });
    }

    appointment.status = requestedStatus || nextAllowed;
    await appointment.save();

    res.status(200).json({
      success: true,
      message: `Appointment status updated to '${appointment.status}'`,
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/appointments/all (Doctor gets only their own appointments; Admin gets all)
const getAllAppointments = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'doctor') {
      const user = await User.findById(req.user.id);
      const doctor = user
        ? await Doctor.findOne({ $or: [{ userId: req.user.id }, { name: user.name }] })
        : null;
      if (doctor) {
        query = { doctorId: doctor._id };
      } else {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
    }

    const appointments = await Appointment.find(query)
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization consultationFee')
      .populate('patientId', 'name email phone');

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/appointments/check-slot (Verify slot availability for selected date & time)
const checkSlotAvailability = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot } = req.query;
    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'doctorId, date, and timeSlot query parameters are required'
      });
    }

    const bookingDate = new Date(date);
    bookingDate.setUTCHours(0, 0, 0, 0);

    const clash = await Appointment.findOne({
      doctorId,
      date: bookingDate,
      timeSlot,
      status: { $ne: 'cancelled' }
    });

    res.status(200).json({
      success: true,
      available: !clash,
      message: clash ? 'Slot is already booked for this doctor' : 'Slot is available'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getAllAppointments,
  checkSlotAvailability
};
