const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');

// In-memory cache with 60-second TTL
const doctorCache = new NodeCache({ stdTTL: 60 });
const CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors (Public, cached 60s)
const getDoctors = async (req, res, next) => {
  try {
    const cachedData = doctorCache.get(CACHE_KEY);
    if (cachedData) {
      res.setHeader('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        source: 'cache',
        count: cachedData.length,
        data: cachedData
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 });
    doctorCache.set(CACHE_KEY, doctors);

    res.setHeader('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      source: 'database',
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/doctors/:id (Doctor only - toggle/update isAvailable and invalidate cache)
const updateDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Toggle or set availability
    if (typeof isAvailable === 'boolean') {
      doctor.isAvailable = isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();

    // Invalidate the cache key so next GET /api/v1/doctors is a MISS
    doctorCache.del(CACHE_KEY);
    console.log(`[Cache Invalidation] Cache key '${CACHE_KEY}' deleted after doctor update`);

    res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable}`,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  updateDoctorAvailability,
  doctorCache,
  CACHE_KEY
};
