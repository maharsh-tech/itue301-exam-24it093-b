const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', (data) => {
  try {
    const startTime = new Date().toISOString();
    console.log(`[REMINDER] start at ${startTime} | Sending SMS reminder for Appointment #${data.appointmentNo} with Dr. ${data.doctorName} on ${data.date} at ${data.timeSlot}`);

    // Asynchronous simulated SMS reminder (takes 2 seconds)
    setTimeout(() => {
      try {
        const doneTime = new Date().toISOString();
        console.log(`[REMINDER] done at ${doneTime} | SMS delivered to patient for Appointment #${data.appointmentNo}`);
      } catch (innerErr) {
        console.error(`[REMINDER Error] Failed during delivery: ${innerErr.message}`);
      }
    }, 2000);
  } catch (err) {
    console.error(`[REMINDER Error] Listener failed: ${err.message}`);
  }
});

console.log('[Events] Reminder listener registered for appointment-booked');
