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
const swaggerRouter = require("./Config/swagger.js");
const { initHelper } = require("./utils/registerHelpers.js");


connectDatabase();
initHelper();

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

app.get("/", (req, res) => {
  res.render("login", {
    title: "Care Cradle - Home",
    message: "Welcome to Care Cradle"
  });
});


//SwaggerRouter
app.use('/', swaggerRouter);

app.use("/user", userRouter)
app.use("/admin", adminAuthRoutes);
app.use("/nurse", nurseRouter);

// app.use("/user", usersRoutes);
app.get("/", adminAuthController.index)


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