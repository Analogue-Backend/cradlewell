const mongoose = require("mongoose");

const DeleteAccountSchema = new mongoose.Schema({
  userName: { type: String },
  phone: { type: String },
  reason: { type: String },
  deletedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("DeleteAccount", DeleteAccountSchema);
