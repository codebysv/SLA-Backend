
const mongoose = require("mongoose");

const Ticket = require("../models/Ticket");
const User = require("../models/User");
const SLARule = require("../models/SLARule");
const AuditLog = require("../models/AuditLog");

// ==========================================
// CREATE TICKET
// ==========================================

const createTicket = async (req, res) => {
    try {
        const { title, description, priority, assignedTo } = req.body;

        // Validate required fields
        if (!title || !description || !priority) {
            return res.status(400).json({
                success: false,
                message: "Title, description and priority are required"
            });
        }

        // Normalize priority
        const normalizedPriority = priority.toUpperCase().trim();

        const validPriorities = [
            "LOW",
            "MEDIUM",
            "HIGH",
            "CRITICAL"
        ];

        if (!validPriorities.includes(normalizedPriority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid priority"
            });
        }

        // Fetch matching SLA rule
        const slaRule = await SLARule.findOne({
            priority: normalizedPriority
        });

        if (!slaRule) {
            return res.status(404).json({
                success: false,
                message: "SLA rule not found"
            });
        }

        // Validate assigned user
        let assignedUserId = null;

        if (assignedTo) {
            const assignedUser = await User.findOne({
                _id: assignedTo,
                role: "AGENT",
                isActive: true
            });

            if (!assignedUser) {
                return res.status(400).json({
                    success: false,
                    message: "Assigned user does not exist or is inactive"
                });
            }

            assignedUserId = assignedUser._id;
        }

        // Calculate SLA deadlines
        const currentTime = new Date();

        const responseDeadline = new Date(
            currentTime.getTime() +
            slaRule.responseTimeLimit * 60 * 60 * 1000
        );

        const resolutionDeadline = new Date(
            currentTime.getTime() +
            slaRule.resolutionTimeLimit * 60 * 60 * 1000
        );

        // Create ticket
        const ticket = await Ticket.create({
            title: title.trim(),
            description: description.trim(),
            priority: normalizedPriority,
            status: "OPEN",
            createdBy: req.user._id,
            assignedTo: assignedUserId,

            SLA: {
                responseTimeLimit: slaRule.responseTimeLimit,
                resolutionTimeLimit: slaRule.resolutionTimeLimit,
                responseDeadline,
                resolutionDeadline,
                responseBreached: false,
                resolutionBreached: false
            },

            RESPONSES: []
        });

        // Create audit log
        await AuditLog.create({
            ticketId: ticket._id,
            actorId: req.user._id,
            action: "TICKET_CREATED",
            details: "Ticket created with " + normalizedPriority + " priority"
        });

        return res.status(201).json({
            success: true,
            message: "Ticket created successfully",
            ticket
        });

    } catch (error) {
        console.error("Create Ticket Error:", error);

        return res.status(500).json({
            success: false,
            message: "Ticket creation failed"
        });
    }
};


// ==========================================
// GET ALL TICKETS - ROLE-BASED ACCESS
// ==========================================

const getAllTickets = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "REQUESTER") {

            // Requesters see only their own tickets
            filter.createdBy = req.user._id;

        } else if (req.user.role === "AGENT") {

            // Agents see only tickets assigned to them
            filter.assignedTo = req.user._id;

        } else if (req.user.role === "ADMIN") {

            // Admins can see all tickets
            filter = {};

        } else {
            return res.status(403).json({
                success: false,
                message: "Unauthorized role"
            });
        }

        const tickets = await Ticket.find(filter)
            .populate("createdBy", "name email")
            .populate("assignedTo", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: tickets.length,
            tickets
        });

    } catch (error) {
        console.error("Get Tickets Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tickets"
        });
    }
};


// ==========================================
// GET TICKET BY ID
// ==========================================

const getTicketById = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id)
            .populate("createdBy", "name email")
            .populate("assignedTo", "name email")
            .populate("RESPONSES.by", "name email");

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found"
            });
        }

        return res.status(200).json({
            success: true,
            ticket
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket ID"
            });
        }

        console.error("Get Ticket Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch ticket"
        });
    }
};


// ==========================================
// ASSIGN TICKET TO EMPLOYEE
// ==========================================

const assignTicket = async (req, res) => {
    try {
        const { assignedTo } = req.body;
        const { id } = req.params;

        if (!assignedTo) {
            return res.status(400).json({
                success: false,
                message: "Employee ID is required"
            });
        }

        if (
            !mongoose.isValidObjectId(id) ||
            !mongoose.isValidObjectId(assignedTo)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket ID or employee ID"
            });
        }

        const ticket = await Ticket.findById(id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found"
            });
        }

        const employee = await User.findOne({
            _id: assignedTo,
            role: "AGENT",
            isActive: true
        });

        if (!employee) {
            return res.status(400).json({
                success: false,
                message: "Active AGENT not found"
            });
        }

        const previousAssignee = ticket.assignedTo;

        ticket.assignedTo = employee._id;
        ticket.updatedAt = new Date();

        await ticket.save();

        await AuditLog.create({
            ticketId: ticket._id,
            actorId: req.user._id,
            action: "TICKET_ASSIGNED",
            details: `Ticket assigned to ${employee.name}`
        });

        await ticket.populate("assignedTo", "name email");

        return res.status(200).json({
            success: true,
            message: "Ticket assigned successfully",
            previousAssignee,
            ticket
        });

    } catch (error) {
        console.error("Assign Ticket Error:", error);

        return res.status(500).json({
            success: false,
            message: "Ticket assignment failed"
        });
    }
};


// ==========================================
// ADD RESPONSE TO TICKET
// ==========================================

const addResponse = async (req, res) => {
    try {
        const { message } = req.body;
        const { id } = req.params;

        // Validate message
        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Response message is required"
            });
        }

        // Validate ticket ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket ID"
            });
        }

        // Find ticket
        const ticket = await Ticket.findById(id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found"
            });
        }

        // Check authorization
        const isCreator =
            ticket.createdBy.toString() === req.user._id.toString();

        const isAssignedAgent =
            ticket.assignedTo &&
            ticket.assignedTo.toString() === req.user._id.toString() &&
            req.user.role === "AGENT";

        if (!isCreator && !isAssignedAgent) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to respond to this ticket"
            });
        }

        // Prevent responses to resolved tickets
        if (ticket.status === "RESOLVED") {
            return res.status(400).json({
                success: false,
                message: "Cannot respond to a resolved ticket"
            });
        }

        // Add response
        ticket.RESPONSES.push({
            message: message.trim(),
            by: req.user._id,
            createdAt: new Date()
        });

        // Record first response from assigned agent
        if (isAssignedAgent && !ticket.firstResponseAt) {
            ticket.firstResponseAt = new Date();
        }

        ticket.updatedAt = new Date();

        await ticket.save();

        // Create audit log
        await AuditLog.create({
            ticketId: ticket._id,
            actorId: req.user._id,
            action: "TICKET_RESPONSE_ADDED",
            details: "Response added to ticket"
        });

        await ticket.populate("RESPONSES.by", "name email");

        return res.status(201).json({
            success: true,
            message: "Response added successfully",
            ticket
        });

    } catch (error) {
        console.error("Add Response Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add response"
        });
    }
};


// ==========================================
// UPDATE TICKET STATUS
// ==========================================

const updateTicketStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const ticketId = req.params.id;

        const validStatuses = [
            "OPEN",
            "IN_PROGRESS",
            "RESOLVED"
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket status"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(ticketId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket ID"
            });
        }

        const ticket = await Ticket.findById(ticketId);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found"
            });
        }

        // Only assigned agent or admin can update status
        if (
            req.user.role !== "ADMIN" &&
            (
                !ticket.assignedTo ||
                ticket.assignedTo.toString() !== req.user._id.toString()
            )
        ) {
            return res.status(403).json({
                success: false,
                message: "Only the assigned agent or admin can update ticket status"
            });
        }

        if (ticket.status === "RESOLVED") {
            return res.status(400).json({
                success: false,
                message: "Resolved tickets cannot be updated"
            });
        }

        const oldStatus = ticket.status;

        ticket.status = status;
        ticket.updatedAt = new Date();

        if (status === "RESOLVED") {
            ticket.resolvedAt = new Date();
        }

        await ticket.save();

        await AuditLog.create({
            ticketId: ticket._id,
            actorId: req.user._id,
            action: "TICKET_STATUS_UPDATED",
            details: `Status changed from ${oldStatus} to ${status}`
        });

        return res.status(200).json({
            success: true,
            message: "Ticket status updated successfully",
            ticket
        });

    } catch (error) {
        console.error("Update Ticket Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Ticket status update failed"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    createTicket,
    getAllTickets,
    getTicketById,
    assignTicket,
    addResponse,
    updateTicketStatus
};
