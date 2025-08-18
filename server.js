const express = require("express");
const dotenv = require("dotenv").config();
const cors = require("cors");
var path = require("path");
var hbs = require("hbs");
const fileUpload = require("express-fileupload");
var session = require("express-session");
var flash = require("connect-flash");
const connectDatabase = require("./Config/DBconnect.js");
const mongoDBSession = require("connect-mongodb-session")(session);
const adminAuthRoutes = require("./AdminPanel/Routes/adminAuthRoutes.js");
const moment = require('moment');
const userRouter = require("./UserApplication/Routes/userRouter.js");
const adminAuthController = require("./AdminPanel/Controllers/adminAuthController");
const nurseRouter = require("./NurseApplication/Routes/nurseRouter.js")
const swaggerRouter=require("./Config/swagger.js")


connectDatabase();

const app = express();

const store = new mongoDBSession({
  uri: process.env.MONGO_URI,
  collection: "userSessions",
});

app.use(
  session({
    secret: "thisIsSecretKey",
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 2,
    },
    resave: false,
    saveUninitialized: false,
    store: store,
  })
);

app.use(flash());
app.use(
  fileUpload({
    limits: { fileSize: 200 * 1024 * 1024 }, // 50MB limit
    abortOnLimit: true,
  })
);

app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(express.json({ limit: "50mb" }));

const corsOptions = {
  origin: "*",
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  preflightContinue: false,
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions)); // Use the cors middleware with your options

//TEMPLATE ENGINE
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "hbs");
app.engine("html", hbs.__express);
app.use(express.static(path.join(__dirname, "public")));
app.use("/images", express.static(path.join(__dirname, "images")));
hbs.registerPartials(path.join(__dirname, "views", "partials"));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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


hbs.registerHelper('formatDate11', function (date) {
  if (!date) return '';
  return new Date(date).toISOString().split('T')[0]; // '2025-04-28'
});

hbs.registerHelper('formatDateForInput', function (date) {
  if (!date) return '';
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`; // This is required for input[type=date]
});


hbs.registerHelper('inc', function (value) {
  return parseInt(value) + 1;
});

hbs.registerHelper('eq', function (a, b) {
  return a === b;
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
  let date = new Date(value);
  if (isNaN(date.getTime())) {
    return "Invalid Date";
  }
  let year = date.getFullYear().toString();
  let month = (date.getMonth() + 1).toString().padStart(2, "0");
  let day = date.getDate().toString().padStart(2, "0");
  let formattedDateTime = `${year}-${month}-${day}`;
  return formattedDateTime;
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

hbs.registerPartials(path.join(process.cwd(), "views/partials"));
hbs.registerPartials(path.join(__dirname, 'views/partials'));

hbs.registerHelper('splitStartTime', function (timeSlot) {
  // Split "11:00AM - 3:00PM" into start and convert to 24h for <input type="time">
  const [start, end] = timeSlot.split(' - ');
  const [time, period] = start.match(/(\d{1,2}:\d{2})(AM|PM)/).slice(1);
  let [hours, minutes] = time.split(':').map(Number);

  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  return `${String(hours).padStart(2, '0')}:${minutes}`;
});


app.use((req, res, next) => {
  const user = req.session.admin;
  res.locals.isAdmin = user ? !user.isSubAdmin : false;
  res.locals.permissions = user?.permissions || [];
  next();
});

app.get("/",(req,res)=>{
  res.render("login", {
    title: "Care Cradle - Home",
    message: "Welcome to Care Cradle"
  });
});


//SwaggerRouter
app.use('/',swaggerRouter);

app.use("/user", userRouter)
app.use("/admin", adminAuthRoutes);
app.use("/nurse", nurseRouter);

// app.use("/user", usersRoutes);
app.get("/",adminAuthController.index)


app.use((req, res) => {
  res.status(404).render("404", {
    title: "Page Not Found",
    message: "Oops! The page you are looking for does not exist.",
  });
});

const port = process.env.PORT;

app.listen(port, async (req, res) => {
  console.log(`Server is running on http://localhost:${port}`);
});

process.env.TZ = "Asia/Calcutta";