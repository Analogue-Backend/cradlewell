const { getAgenda } = require("../agenda");

exports.oneHourBeforeNotification = async (notifyTime, nurseId, subscriptionId, userId) => {
    const agenda = getAgenda();
    await agenda.cancel({ name: "one hour before", "data.subscriptionId": subscriptionId });
    await agenda.schedule(notifyTime, 'one hour before', { nurseId, subscriptionId, userId })
    console.log(`notification schedule successfully ${notifyTime} and ${nurseId}`)
}

