var hbs = require("hbs");

exports.initHelper = () => {
    hbs.registerHelper("DateTime", function (value) {
        return value.toLocaleString();
    });

    hbs.registerHelper("DateTime2", function (value) {
        if (!value) return "";
        let year = value.getFullYear().toString();
        let month = (value.getMonth() + 1).toString().padStart(2, "0");
        let day = value.getDate().toString().padStart(2, "0");
        let hours = value.getHours().toString().padStart(2, "0");
        let minutes = value.getMinutes().toString().padStart(2, "0");

        let formattedDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;
        return formattedDateTime;
    });
    hbs.registerHelper('formatDate', function (date) {
        const d = new Date(date);
        return d.toISOString().split('T')[0]; // formats as yyyy-mm-dd
    });
    hbs.registerHelper("range", function (from, to, block) {
  let result = "";
  for (let i = from; i <= to; i++) {
    result += block.fn(i);
  }
  return result;
});
hbs.registerHelper('ifEquals', function (a, b, options) {
  return (a.toString() === b?.toString()) ? options.fn(this) : options.inverse(this);
});

hbs.registerHelper("timeAgoWithLimit", function (date, options) {
    const now = new Date();
    const past = new Date(date);
    const diff = (now - past) / 1000; // seconds

    const days = diff / (60 * 60 * 24);

    // If more than 10 days → show formatted date
    if (days > 10) {
        // Call your existing helper
        return options.data.root.formatDateForInput
            ? options.data.root.formatDateForInput(date)
            : date;  // fallback
    }

    // Below 10 days → show "time ago"
    if (diff < 60) return `${Math.floor(diff)} sec ago`;

    const mins = diff / 60;
    if (mins < 60) return `${Math.floor(mins)} min ago`;

    const hours = mins / 60;
    if (hours < 24) return `${Math.floor(hours)} hrs ago`;

    if (days < 7) return `${Math.floor(days)} days ago`;

    const weeks = days / 7;
    return `${Math.floor(weeks)} weeks ago`;
});


    hbs.registerHelper('formatDate11', function (date) {
        if (!date) return '';
        return new Date(date).toISOString().split('T')[0]; // '2025-04-28'
    });

hbs.registerHelper('contains', function(item, list, options) {
    if (!list) return options.inverse(this);

    const arr = Array.isArray(list) ? list : [list];
    const strItem = item != null ? item.toString() : '';

    const found = arr.some(i => i != null && i.toString() === strItem);

    return found ? options.fn(this) : options.inverse(this);
});


    hbs.registerHelper('formatDateForInput', function (date) {
        if (!date) return '';
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${day}-${month}-${year}`; // This is required for input[type=date]
    });


    const moment = require('moment'); // for date comparison

    // Helper to check if a date is past today
    hbs.registerHelper('isPastDate', function (date) {
        if (!date) return false;
        return moment(date).isBefore(moment(), 'day'); // true if date < today
    });

    // Helper to do logical OR
    hbs.registerHelper('or', function (a, b) {
        return a || b;
    });


    hbs.registerHelper('inc', function (value) {
        return parseInt(value) + 1;
    });
    hbs.registerHelper("and", function (a, b) {
        return a && b;
    });

    // In your Handlebars helpers file
    hbs.registerHelper('contains', function (str, substring) {
        return str && str.toLowerCase().includes(substring.toLowerCase());
    });

    // Example helpers (you'll need to implement these)
    hbs.registerHelper('countUnread', function (notifications) {
        return notifications.filter(n => !n.read).length;
    });

    hbs.registerHelper('countRead', function (notifications) {
        return notifications.filter(n => n.read).length;
    });

    hbs.registerHelper("or", function (a, b) {
        return a || b;
    });

    hbs.registerHelper("not", function (a) {
        return !a;
    });

    hbs.registerHelper('eq', function (a, b) {
        return String(a) === String(b);
    });
    hbs.registerHelper("parseStartTime", function (timeSlot) {
        if (!timeSlot) return "08:00:00";
        const start = timeSlot.split("-")[0].trim(); // "7:00 AM"
        return moment(start, ["h:mm A"]).format("HH:mm:ss");
    });

    hbs.registerHelper("parseEndTime", function (timeSlot) {
        if (!timeSlot) return "12:00:00";
        const end = timeSlot.split("-")[1].trim(); // "11:00 AM"
        return moment(end, ["h:mm A"]).format("HH:mm:ss");
    });

    hbs.registerHelper("getSlotColor", function (timeSlot) {
        const start = moment(timeSlot.split("-")[0].trim(), "h:mm A");
        const end = moment(timeSlot.split("-")[1].trim(), "h:mm A");
        const duration = moment.duration(end.diff(start)).asHours();
        if (duration <= 4) return "#28a745";     // green
        if (duration <= 8) return "#ffc107";     // yellow
        return "#dc3545";                        // red
    });

    hbs.registerHelper('json', function (context) {
        return JSON.stringify(context);
    });

    hbs.registerHelper("DateTime3", function (value) {
        if (!value) return "N/A";

        // Ensure value is a string
        if (typeof value !== "string") {
            value = value.toString();
        }

        // Normalize date separators
        let normalized = value.replace(/[-/]/g, '/'); // supports both - and /
        let parts = normalized.split('/');
        // if (parts.length !== 3) return "Invalid Date";

        let [day, month, year] = parts.map(part => parseInt(part, 10));
        let date = new Date(year, month - 1, day);

        if (isNaN(date.getTime())) {
            return "Invalid Date";
        }
        return `${day.toString().padStart(2, '0')}-${month.toString().padStart(2, '0')}-${year}`;
    });

  hbs.registerHelper("DateTime7", function (value) {
  if (!value) return "";

  // Handle Mongoose date objects or plain JS dates
  let dateValue = value;
  if (typeof value === "object" && value.toISOString) {
    dateValue = value.toISOString();
  }

  let date = new Date(dateValue);
  if (isNaN(date.getTime())) {
    return "Invalid Date";
  }

  let year = date.getFullYear().toString();
  let month = (date.getMonth() + 1).toString().padStart(2, "0");
  let day = date.getDate().toString().padStart(2, "0");

  return `${day}-${month}-${year}`;
});

    hbs.registerHelper('isSelected', function(optionId, selectedArray) {
    if (!selectedArray) return '';
    return selectedArray.includes(optionId.toString()) ? 'selected' : '';
});


hbs.registerHelper('formatDateForInput', function(date) {
  if (!date) return '';
  
  const d = new Date(date);
  
  // Check if the date is valid
  if (isNaN(d.getTime())) return '';

  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const year = d.getFullYear();

  return `${year}-${month}-${day}`; // YYYY-MM-DD for <input type="date">
});



    hbs.registerHelper("stars", function (rating) {
        let stars = "";
        for (let i = 0; i < rating; i++) {
            stars += '<i class="fa fa-star" style="color: gold;"></i>';
        }
        return new hbs.handlebars.SafeString(stars);
    });



    hbs.registerHelper('lowercase', function (str) {
        return str ? str.toLowerCase() : '';
    });

    hbs.registerHelper('capitalize', function (str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    });

    hbs.registerHelper("DateTime4", function (value) {
        if (!value) return "";
        let date = new Date(value);
        if (isNaN(date.getTime())) {
            return "Invalid Date";
        }
        let year = date.getFullYear().toString();
        let month = (date.getMonth() + 1).toString().padStart(2, "0");
        let day = date.getDate().toString().padStart(2, "0");
        let formattedDateTime = `${day}-${month}-${year}`; // Format for HTML date input (YYYY-MM-DD)
        return formattedDateTime;
    });
    hbs.registerHelper("arrayContains", function (array, value, options) {
        if (options && typeof options.fn === "function") {
            if (Array.isArray(array) && array.includes(value)) {
                return options.fn(this);
            } else {
                return options.inverse(this);
            }
        } else {
            return Array.isArray(array) && array.includes(value);
        }
    });
    hbs.registerHelper("or", function (a, b) {
        return a || b;
    });
    hbs.registerHelper('splitStartTime', function (timeSlot) {
        // Split "11:00AM - 3:00PM" into start and convert to 24h for <input type="time">
        const [start, end] = timeSlot.split(' - ');
        const [time, period] = start.match(/(\d{1,2}:\d{2})(AM|PM)/).slice(1);
        let [hours, minutes] = time.split(':').map(Number);

        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        return `${String(hours).padStart(2, '0')}:${minutes}`;
    });
    hbs.registerHelper('splitStartTime', function (timeSlot) {
        // Split "11:00AM - 3:00PM" into start and convert to 24h for <input type="time">
        const [start, end] = timeSlot.split(' - ');
        const [time, period] = start.match(/(\d{1,2}:\d{2})(AM|PM)/).slice(1);
        let [hours, minutes] = time.split(':').map(Number);

        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        return `${String(hours).padStart(2, '0')}:${minutes}`;
    });

}