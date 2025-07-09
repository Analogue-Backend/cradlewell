const mongoose = require('mongoose');

const homeBannerSchema = new mongoose.Schema({
  bannerImg: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('HomeBanners', homeBannerSchema);
