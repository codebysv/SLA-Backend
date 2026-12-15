
const mongoose = require("mongoose");

const slaRuleSchema = new mongoose.Schema(
    {
        priority: {
            type: String,
            required: true,
            unique: true
        },

        responseTimeLimit: {
            type: Number,
            required: true
        },

        resolutionTimeLimit: {
            type: Number,
            required: true
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        updatedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        versionKey: false
    }
);

module.exports = mongoose.model("SLARule", slaRuleSchema, "sla_rules");
