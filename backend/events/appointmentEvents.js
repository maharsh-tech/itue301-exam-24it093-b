const { EventEmitter } = require('events');

class AppointmentEvents extends EventEmitter {}

// Single shared instance across the application
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
