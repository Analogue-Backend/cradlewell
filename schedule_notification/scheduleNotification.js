const { getAgenda } = require("../agenda");

exports.oneHourBeforeNotification = async (notifyTime, nurseId, subscriptionId) => {
    const agenda = getAgenda();
    await agenda.schedule(notifyTime, 'one hour before', { nurseId, subscriptionId })
    console.log(`notification schedule successfully ${notifyTime} and ${nurseId}`)
}

