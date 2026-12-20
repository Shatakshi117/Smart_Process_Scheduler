
const pool = require("../config/db");

// GET /api/history
// Retrieve all saved scheduling runs
const getAllHistory = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                sr.run_id,
                sr.process_set_id,
                ps.set_name,
                sr.algorithm,
                sr.time_quantum,
                sr.average_waiting_time,
                sr.average_turnaround_time,

                (
                    SELECT COUNT(*)
                    FROM scheduling_results sr2
                    WHERE sr2.run_id = sr.run_id
                ) AS process_count,

                sr.created_at

            FROM scheduling_runs sr

            JOIN process_sets ps
                ON sr.process_set_id = ps.process_set_id

            ORDER BY sr.created_at DESC
        `);

        res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("Error retrieving history:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve scheduling history."
        });
    }
};


// GET /api/history/:runId
// Retrieve one scheduling run
const getHistoryById = async (req, res) => {
    try {
        const runId = Number(req.params.runId);

        if (!Number.isInteger(runId) || runId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Run ID must be a positive integer."
            });
        }

        const [rows] = await pool.query(
            `SELECT
                sr.run_id,
                sr.process_set_id,
                ps.set_name,
                sr.algorithm,
                sr.time_quantum,
                sr.average_waiting_time,
                sr.average_turnaround_time,
                sr.created_at
             FROM scheduling_runs sr
             JOIN process_sets ps
                ON sr.process_set_id = ps.process_set_id
             WHERE sr.run_id = ?`,
            [runId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Scheduling run not found."
            });
        }

        res.status(200).json({
            success: true,
            data: rows[0]
        });

    } catch (error) {
        console.error("Error retrieving scheduling run:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve scheduling run."
        });
    }
};


// GET /api/history/:runId/results
// Retrieve process-wise results of one scheduling run
const getHistoryResults = async (req, res) => {
    try {
        const runId = Number(req.params.runId);

        if (!Number.isInteger(runId) || runId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Run ID must be a positive integer."
            });
        }

        // First check whether the scheduling run exists
        const [runRows] = await pool.query(
            "SELECT run_id FROM scheduling_runs WHERE run_id = ?",
            [runId]
        );

        if (runRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Scheduling run not found."
            });
        }

        // LEFT JOIN keeps history even if the original process is deleted
        const [rows] = await pool.query(
            `SELECT
                sr.result_id,
                sr.run_id,
                sr.process_id,
                COALESCE(
                    sr.process_name,
                    p.process_name,
                    'Deleted Process'
                ) AS process_name,
                sr.completion_time,
                sr.turnaround_time,
                sr.waiting_time
             FROM scheduling_results sr
             LEFT JOIN processes p
                ON sr.process_id = p.process_id
             WHERE sr.run_id = ?
             ORDER BY sr.result_id ASC`,
            [runId]
        );

        res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {
        console.error("Error retrieving scheduling results:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve scheduling results."
        });
    }
};


// Export controller functions
module.exports = {
    getAllHistory,
    getHistoryById,
    getHistoryResults
};
