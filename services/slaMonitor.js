
const Ticket = require("../models/Ticket");
const AuditLog = require("../models/AuditLog");

const checkSLABreaches = async () => {
    try {
        const now = new Date();

        // Check all tickets, including resolved tickets
        const tickets = await Ticket.find();

        let breachedCount = 0;

        for (const ticket of tickets) {
            let updated = false;
            const actorId = ticket.assignedTo || ticket.createdBy;

            // Check response SLA
            const responseMissed = ticket.firstResponseAt
                ? ticket.firstResponseAt > ticket.SLA.responseDeadline
                : now > ticket.SLA.responseDeadline;

            if (responseMissed && !ticket.SLA.responseBreached) {
                ticket.SLA.responseBreached = true;
                updated = true;

                await AuditLog.create({
                    ticketId: ticket._id,
                    actorId,
                    action: "RESPONSE_SLA_BREACHED",
                    details: "First response deadline exceeded"
                });
            }

            // Check resolution SLA
            const resolutionMissed = ticket.resolvedAt
                ? ticket.resolvedAt > ticket.SLA.resolutionDeadline
                : now > ticket.SLA.resolutionDeadline;

            if (resolutionMissed && !ticket.SLA.resolutionBreached) {
                ticket.SLA.resolutionBreached = true;
                updated = true;

                await AuditLog.create({
                    ticketId: ticket._id,
                    actorId,
                    action: "RESOLUTION_SLA_BREACHED",
                    details: "Resolution deadline exceeded"
                });
            }

            if (updated) {
                ticket.updatedAt = now;
                await ticket.save();
                breachedCount++;
            }
        }

        console.log(
            `SLA Monitoring completed. Tickets updated: ${breachedCount}`
        );

        return breachedCount;

    } catch (error) {
        console.error("SLA Monitoring Error:", error.message);
        throw error;
    }
};

module.exports = { checkSLABreaches };
