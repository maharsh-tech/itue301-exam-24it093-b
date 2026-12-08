require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const { Appointment } = require('./models/Appointment');

const seedData = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot';
    await mongoose.connect(mongoUri);
    console.log(`[Seed] Connected to MongoDB at ${mongoUri}`);

    // Clear existing collections
    await User.deleteMany({});
    await Doctor.deleteMany({});
    await Appointment.deleteMany({});
    console.log('[Seed] Cleared existing users, doctors, and appointments');

    // Create Demo Accounts for all 3 roles: doctor, patient, admin
    const salt = await bcrypt.genSalt(10);
    const doctorPassword = await bcrypt.hash('doctor123', salt);
    const patientPassword = await bcrypt.hash('patient123', salt);
    const adminPassword = await bcrypt.hash('admin123', salt);

    const users = await User.create([
      {
        name: 'Dr. Sarah Patel',
        email: 'doctor@medislot.com',
        password: doctorPassword,
        phone: '9876543210',
        role: 'doctor'
      },
      {
        name: 'John Doe',
        email: 'patient@medislot.com',
        password: patientPassword,
        phone: '9123456780',
        role: 'patient'
      },
      {
        name: 'MediSlot Admin',
        email: 'admin@medislot.com',
        password: adminPassword,
        phone: '9998887770',
        role: 'admin'
      }
    ]);
    console.log(`[Seed] Created ${users.length} users (doctor, patient, admin)`);

    // Seed at least 3 doctors (one with isAvailable: false)
    const doctors = await Doctor.create([
      {
        name: 'Dr. Sarah Patel',
        specialization: 'Cardiologist',
        consultationFee: 500,
        userId: users[0]._id, // Link doctor entity to login user
        isAvailable: true
      },
      {
        name: 'Dr. Rajesh Sharma',
        specialization: 'Dermatologist',
        consultationFee: 400,
        isAvailable: true
      },
      {
        name: 'Dr. Anita Desai',
        specialization: 'Neurologist',
        consultationFee: 800,
        isAvailable: false // Requirement: one with isAvailable: false
      },
      {
        name: 'Dr. Vikram Mehta',
        specialization: 'General Physician',
        consultationFee: 300,
        isAvailable: true
      }
    ]);
    console.log(`[Seed] Created ${doctors.length} doctors (including Dr. Anita Desai with isAvailable: false)`);

    console.log('\n================ SEED SUMMARY ================');
    console.log('Patient Login : email: patient@medislot.com | pass: patient123 (role: patient)');
    console.log('Doctor Login  : email: doctor@medislot.com  | pass: doctor123  (role: doctor)');
    console.log('Admin Login   : email: admin@medislot.com   | pass: admin123   (role: admin)');
    console.log('Doctors Available:');
    doctors.forEach(d => {
      console.log(` - ${d.name} (${d.specialization}) - Fee: ₹${d.consultationFee} | Available: ${d.isAvailable} [ID: ${d._id}]`);
    });
    console.log('==============================================\n');

    await mongoose.disconnect();
    console.log('[Seed] Database seeded successfully and disconnected.');
    process.exit(0);
  } catch (error) {
    console.error(`[Seed Error] Failed to seed database: ${error.message}`);
    process.exit(1);
  }
};

seedData();
