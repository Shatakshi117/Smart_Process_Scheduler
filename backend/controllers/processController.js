
const pool = require("../config/db");

// Common validation function
const validateProcess = (processData) => {
    const {
        process_name,
        arrival_time,
        burst_time,
        priority
    } = processData;

    if (
        typeof process_name !== "string" ||
        process_name.trim() === ""
    ) {
        return "Process name is required.";
    }

    if (!Number.isInteger(arrival_time) || arrival_time < 0) {
        return "Arrival time must be a non-negative integer.";
    }

    if (!Number.isInteger(burst_time) || burst_time <= 0) {
        return "Burst time must be a positive integer.";
    }

    if (!Number.isInteger(priority) || priority <= 0) {
        return "Priority must be a positive integer.";
    }

    return null;
};


// POST - Add a process
const createProcess = async (req, res) => {
    try {
        const {
            process_set_id,
            process_name,
            arrival_time,
            burst_time,
            priority
        } = req.body;

        if (!Number.isInteger(process_set_id) || process_set_id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid process set ID is required."
            });
        }

        const validationError = validateProcess(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const [sets] = await pool.query(
            "SELECT process_set_id FROM process_sets WHERE process_set_id = ?",
            [process_set_id]
        );

        if (sets.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Process set not found."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO processes
            (process_set_id, process_name, arrival_time, burst_time, priority)
            VALUES (?, ?, ?, ?, ?)`,
            [
                process_set_id,
                process_name.trim(),
                arrival_time,
                burst_time,
                priority
            ]
        );

        res.status(201).json({
            success: true,
            message: "Process added successfully!",
            data: {
                process_id: result.insertId,
                process_set_id,
                process_name: process_name.trim(),
                arrival_time,
                burst_time,
                priority
            }
        });

    } catch (error) {
        console.error("Create process error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to add process."
        });
    }
};


// GET - Retrieve processes belonging to a process set
const getProcessesBySet = async (req, res) => {
    try {
        const processSetId = Number(req.query.process_set_id);

        if (!Number.isInteger(processSetId) || processSetId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid process_set_id is required."
            });
        }

        const [rows] = await pool.query(
            `SELECT * FROM processes
             WHERE process_set_id = ?
             ORDER BY process_id ASC`,
            [processSetId]
        );

        res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("Get processes error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve processes."
        });
    }
};


// GET - Retrieve one process
const getProcessById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid process ID."
            });
        }

        const [rows] = await pool.query(
            "SELECT * FROM processes WHERE process_id = ?",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Process not found."
            });
        }

        res.status(200).json({
            success: true,
            data: rows[0]
        });

    } catch (error) {
        console.error("Get process error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve process."
        });
    }
};


// PUT - Update a process
const updateProcess = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid process ID."
            });
        }

        const validationError = validateProcess(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const [existing] = await pool.query(
            "SELECT process_id FROM processes WHERE process_id = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Process not found."
            });
        }

        await pool.query(
            `UPDATE processes
             SET process_name = ?, arrival_time = ?,
                 burst_time = ?, priority = ?
             WHERE process_id = ?`,
            [
                req.body.process_name.trim(),
                req.body.arrival_time,
                req.body.burst_time,
                req.body.priority,
                id
            ]
        );

        res.status(200).json({
            success: true,
            message: "Process updated successfully!"
        });

    } catch (error) {
        console.error("Update process error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update process."
        });
    }
};


// DELETE - Delete a process
// Saved scheduling history will be preserved by ON DELETE SET NULL
const deleteProcess = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid process ID."
            });
        }

        const [result] = await pool.query(
            "DELETE FROM processes WHERE process_id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Process not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Process deleted successfully! Saved scheduling history has been preserved."
        });

    } catch (error) {
        console.error("Delete process error:", error.message);

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "Deletion is still blocked by a foreign key restriction. Check the fk_results_process constraint."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to delete process."
        });
    }
};


// Export controller functions
module.exports = {
    createProcess,
    getProcessesBySet,
    getProcessById,
    updateProcess,
    deleteProcess
};
