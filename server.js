const express = require("express");
const router = express.Router();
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
const nurseRouter = require("./NurseApplication/Routes/nurseRouter.js")
const swaggerRouter = require("./Config/swagger.js");
const { initHelper } = require("./utils/registerHelpers.js");
const { isAdmin } = require("./middlewares/auth.js");
const adminAuthController = require("./AdminPanel/Controllers/adminAuthController.js");
const adminNotificationModel = require("./Models/adminNotificationModel.js");
const {scheduleSlotNotifications,scheduleSubscriptionEndNotifications,scheduleVideoConsultationReminders,resetDailyNotifications} = require("./utils/schedulars.js");


connectDatabase();
initHelper();
scheduleSlotNotifications();
scheduleSubscriptionEndNotifications();
scheduleVideoConsultationReminders();
resetDailyNotifications();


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



app.use((req, res, next) => {
  res.locals.sessionAdmin = req.session.admin || null;
  next();
});



app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(express.json({ limit: "50mb" }));
// ... later ...
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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

app.use(async (req, res, next) => {
  const user = req.session.admin;
  res.locals.isAdmin = user ? !user.isSubAdmin : false;
  res.locals.permissions = user?.permissions || [];
  const allNewNotifications = await adminNotificationModel.find({read:false}).countDocuments();
  res.locals.notificationCount = allNewNotifications;
  next();
});

app.get("/", (req, res) => {
  res.redirect("/admin/login")
});


//SwaggerRouter
app.use('/swagger', isAdmin, swaggerRouter);

app.use("/user", userRouter)
app.use("/admin", adminAuthRoutes);
app.use("/nurse", nurseRouter);


app.use((req, res) => {
  // Render the 404 page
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