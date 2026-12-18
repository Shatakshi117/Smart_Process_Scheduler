//routes/processRoutes.js

const express = require("express");

const router = express.Router();

const {
    createProcess,
    getProcessesBySet,
    getProcessById,
    updateProcess,
    deleteProcess
} = require("../controllers/processController");

// POST - Add a process
router.post("/", createProcess);

// GET - Get processes by process set
router.get("/", getProcessesBySet);

// GET - Get one process
router.get("/:id", getProcessById);

// PUT - Update a process
router.put("/:id", updateProcess);

// DELETE - Delete a process
router.delete("/:id", deleteProcess);

module.exports = router;