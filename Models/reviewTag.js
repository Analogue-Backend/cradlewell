const mongoose = require('mongoose');

const reviewTagSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }
}, { timestamps: true });

module.exports = mongoose.model('ReviewTag', reviewTagSchema);
