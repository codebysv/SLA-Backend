
require("dotenv").config();
const mongoose = require("mongoose");

async function testDatabase() {
    try {
        console.log("Connecting to MongoDB...");

        await mongoose.connect(process.env.MONGO_URI);

        console.log("Connected!");
        console.log("Database:", mongoose.connection.name);

        const db = mongoose.connection.db;

        await db.command({ ping: 1 });
        console.log("Ping successful!");

        const result = await db.collection("connection_test").insertOne({
            message: "Connection successful",
            project: "Ticket Aging Management",
            createdAt: new Date()
        });

        console.log("Inserted ID:", result.insertedId);

        const count = await db.collection("connection_test").countDocuments();

        console.log("Total documents:", count);
        console.log("DATABASE TEST SUCCESSFUL!");

    } catch (error) {
        console.error("DATABASE TEST FAILED:");
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

testDatabase();
