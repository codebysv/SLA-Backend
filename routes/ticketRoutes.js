const express = require("express");
const router = express.Router();

const {
    createTicket,
    getAllTickets,
    getTicketById,
    assignTicket,
    addResponse,
    updateTicketStatus
} = require("../controllers/ticketController");

const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, createTicket);
router.get("/", protect, getAllTickets);
router.get("/:id", protect, getTicketById);
router.patch("/:id/assign", protect, assignTicket);
router.post("/:id/responses", protect, addResponse);
router.patch("/:id/status", protect, updateTicketStatus);
module.exports = router;