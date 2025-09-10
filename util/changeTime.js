const moment = require('moment')
function to24Hour(timeStr) {
    timeStr = timeStr.replace(/([AP]M)$/i, ' $1');
    const [time, modifier] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (modifier.toUpperCase() === 'PM' && hours !== 12) hours += 12;
    if (modifier.toUpperCase() === 'AM' && hours === 12) hours = 0;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

// console.log(to24Hour("2:00PM"));   // Output: "14:00"
// console.log(to24Hour("2:00 PM"));  // Output: "14:00"

exports.convertUtc = (date, time) => {
    console.log(date, time);
    const changeTime = to24Hour(time);
    const istPickupTime = moment.tz(
        `${date} ${changeTime}`,
        "YYYY-MM-DD HH:mm",
        "Asia/Kolkata"
    );

    const pickupDateTimeUTC = istPickupTime.clone().subtract(1, 'hours').utc();
    console.log("Pickup Time", pickupDateTimeUTC)
    return pickupDateTimeUTC;
}