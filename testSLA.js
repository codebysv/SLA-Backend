
require("dotenv").config();

const mongoose = require("mongoose");
const SLARule = require("./models/SLARule");

const createTestRule = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        await SLARule.findOneAndUpdate(
            { priority: "TEST" },
            {
                $set: {
                    priority: "TEST",
                    responseTimeLimit: 1 / 60,
                    resolutionTimeLimit: 2 / 60,
                    updatedBy: "6b17b43fbfbc5dd1e88bb33a",
                    updatedAt: new Date()
                }
            },
            {
                upsert: true,
                new: true,
                runValidators: true
            }
        );

        console.log("TEST SLA rule created successfully!");

    } catch (error) {
        console.error("Test SLA Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createTestRule();
