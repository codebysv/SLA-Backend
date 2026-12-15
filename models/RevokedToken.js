
const mongoose = require("mongoose");

const revokedTokenSchema = new mongoose.Schema(
    {
        token: {
            type: String,
            required: true,
            unique: true
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        versionKey: false
    }
);

// Automatically delete expired revoked tokens
revokedTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model("RevokedToken", revokedTokenSchema, "revoked_tokens");
