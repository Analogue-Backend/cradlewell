const mongoose = require('mongoose');

const yogaSessionsSchema = new mongoose.Schema({
    instructorName:{type: String , required: true},
    instructorImage:{type: String , required: true},
    date:{type : String , required : true},
    startTime:{type : String , required : true},
    zoomLink : {type : String , required : true }
});

module.exports = mongoose.model ('YogaSessions',yogaSessionsSchema)