//controllers/processSetController.js

const pool = require("../config/db");

// CREATE a new process set
const createProcessSet = async (req, res) => {
    try {
        const { set_name } = req.body;

        // Validate process set name
        if (
            typeof set_name !== "string" ||
            set_name.trim() === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Process set name is required."
            });
        }

        // Insert process set into database
        const [result] = await pool.query(
            "INSERT INTO process_sets (set_name) VALUES (?)",
            [set_name.trim()]
        );

        res.status(201).json({
            success: true,
            message: "Process set created successfully!",
            data: {
                process_set_id: result.insertId,
                set_name: set_name.trim()
            }
        });

    } catch (error) {
        console.error("Create process set error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create process set."
        });
    }
};


// GET all process sets
const getAllProcessSets = async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT * FROM process_sets ORDER BY created_at DESC"
        );

        res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("Get process sets error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve process sets."
        });
    }
};

//get one process set
const getProcessSetById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid process set ID."
            });
        }

        const [rows] = await pool.query(
            "SELECT * FROM process_sets WHERE process_set_id = ?",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Process set not found."
            });
        }

        res.status(200).json({
            success: true,
            data: rows[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve process set."
        });
    }
};

//update a process set
const updateProcessSet = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { set_name } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid process set ID."
            });
        }

        if (
            typeof set_name !== "string" ||
            set_name.trim() === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Process set name is required."
            });
        }

        const [existing] = await pool.query(
            "SELECT process_set_id FROM process_sets WHERE process_set_id = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Process set not found."
            });
        }

        await pool.query(
            "UPDATE process_sets SET set_name = ? WHERE process_set_id = ?",
            [set_name.trim(), id]
        );

        res.status(200).json({
            success: true,
            message: "Process set updated successfully!"
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update process set."
        });
    }
};

//delete a process set
const deleteProcessSet = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid process set ID."
            });
        }

        const [result] = await pool.query(
            "DELETE FROM process_sets WHERE process_set_id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Process set not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Process set deleted successfully!"
        });

    } catch (error) {
        console.error("Delete process set error:", error.message);

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "Cannot delete this process set because it has saved scheduling history."
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to delete process set."
        });
    }
};

// Export controller functions
module.exports = {
    createProcessSet,
    getAllProcessSets,
    getProcessSetById,
    updateProcessSet,
    deleteProcessSet
};