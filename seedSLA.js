
require("dotenv").config();

const mongoose = require("mongoose");
const SLARule = require("./models/SLARule");
const User = require("./models/User");

const seedSLA = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected");

        // Existing test user
        const userId = "6b17b43fbfbc5dd1e88bb33a";

        const user = await User.findById(userId);

        if (!user) {
            throw new Error("Test user not found. Check the user ID.");
        }

        const rules = [
            {
                priority: "LOW",
                responseTimeLimit: 24,
                resolutionTimeLimit: 72
            },
            {
                priority: "MEDIUM",
                responseTimeLimit: 8,
                resolutionTimeLimit: 24
            },
            {
                priority: "HIGH",
                responseTimeLimit: 4,
                resolutionTimeLimit: 12
            },
            {
                priority: "CRITICAL",
                responseTimeLimit: 1,
                resolutionTimeLimit: 4
            }
        ];

        for (const rule of rules) {
            await SLARule.findOneAndUpdate(
                { priority: rule.priority },
                {
                    $set: {
                        ...rule,
                        updatedBy: user._id,
                        updatedAt: new Date()
                    }
                },
                {
                    upsert: true,
                    new: true,
                    runValidators: true
                }
            );

            console.log(`${rule.priority} SLA rule saved`);
        }

        console.log("All SLA rules configured successfully!");

    } catch (error) {
        console.error("SLA Seeding Error:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
        console.log("MongoDB Disconnected");
    }
};

seedSLA();
