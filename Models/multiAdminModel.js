const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const MultiAdminSchema = new mongoose.Schema(
  {
    name: String,
    mobile: String,

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },
  role: {
      type: String,
      default: "subadmin" 
    },
    password: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
);

MultiAdminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

module.exports = mongoose.model("MultiAdmin", MultiAdminSchema);
