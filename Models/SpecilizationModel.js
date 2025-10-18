const mongoose = require("mongoose");

const specializationSchema = new mongoose.Schema({
  specializationName: { type: String, required: true }
});

module.exports = mongoose.model("Specialization", specializationSchema);
