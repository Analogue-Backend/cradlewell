const mongoose = require("mongoose");

const connectDatabase = async () => {
    try {
        // console.log(process.env.MONGO_URI);
        await mongoose.connect(process.env.MONGO_URI)
            .then(() => {
                console.log("Database Connected")

            })
            .catch((e) => {
                console.log("hudfguidffugdfuigug", e);
                console.log(e);

            })

    }
    catch (error) {
        console.log(error)
    }
};

module.exports = connectDatabase;