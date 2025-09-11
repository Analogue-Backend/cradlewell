const { Agenda } = require('agenda');
require('dotenv').config();
let agendaInstance = null;

async function initAgenda() {
    agendaInstance = new Agenda({
        db: { address: process.env.MONGO_URI },
    });

    require('./jobs')(agendaInstance);

    await agendaInstance.start();
    console.log('Agenda started for scheduling the notifications');
}

function getAgenda() {
    if (!agendaInstance) {
        throw new Error("Agenda is not initialized. Call initAgenda() first.");
    }
    return agendaInstance;
}

module.exports = { initAgenda, getAgenda };
