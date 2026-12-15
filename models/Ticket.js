
const mongoose = require("mongoose");

// Embedded SLA Schema
const slaSchema = new mongoose.Schema(
    {
        responseTimeLimit: {
            type: Number,
            required: true
        },
        resolutionTimeLimit: {
            type: Number,
            required: true
        },
        responseDeadline: {
            type: Date,
            required: true
        },
        resolutionDeadline: {
            type: Date,
            required: true
        },
        responseBreached: {
            type: Boolean,
            default: false
        },
        resolutionBreached: {
            type: Boolean,
            default: false
        }
    },
    { _id: false }
);

// Embedded Responses Schema
const responseSchema = new mongoose.Schema({
    message: {
        type: String,
        required: true
    },
    by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Main Ticket Schema
const ticketSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true
        },
        description: {
            type: String,
            required: true
        },
        priority: {
            type: String,
            required: true
        },
        status: {
            type: String,
            required: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        firstResponseAt: {
            type: Date,
            default: null
        },
        resolvedAt: {
            type: Date,
            default: null
        },
        updatedAt: {
            type: Date,
            default: Date.now
        },
        SLA: {
            type: slaSchema,
            required: true
        },
        RESPONSES: {
            type: [responseSchema],
            default: []
        }
    },
    {
        versionKey: false
    }
);

module.exports = mongoose.model("Ticket", ticketSchema, "tickets");
