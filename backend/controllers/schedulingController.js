//controllers/schedulingController.js


const pool = require("../config/db");

// POST /api/scheduling/run
// Save one scheduling run and its process-wise results
const saveSchedulingRun = async (req, res) => {
    let connection;

    try {
        const {
            process_set_id,
            algorithm,
            time_quantum,
            average_waiting_time,
            average_turnaround_time,
            results
        } = req.body;

        // 1. Validate process set ID
        if (!Number.isInteger(process_set_id) || process_set_id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid process_set_id is required."
            });
        }

        // 2. Validate algorithm
        const allowedAlgorithms = [
            "FCFS",
            "SJF",
            "PRIORITY",
            "ROUND_ROBIN"
        ];

        if (!allowedAlgorithms.includes(algorithm)) {
            return res.status(400).json({
                success: false,
                message: "Invalid scheduling algorithm."
            });
        }

        // 3. Validate time quantum
        if (algorithm === "ROUND_ROBIN") {
            if (!Number.isInteger(time_quantum) || time_quantum <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Round Robin requires a positive time quantum."
                });
            }
        } else if (time_quantum !== null) {
            return res.status(400).json({
                success: false,
                message: "Time quantum must be null for this algorithm."
            });
        }

        // 4. Validate average metrics
        if (
            typeof average_waiting_time !== "number" ||
            !Number.isFinite(average_waiting_time) ||
            average_waiting_time < 0 ||
            typeof average_turnaround_time !== "number" ||
            !Number.isFinite(average_turnaround_time) ||
            average_turnaround_time < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid average waiting and turnaround times are required."
            });
        }

        // 5. Validate results array
        if (!Array.isArray(results) || results.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one process result is required."
            });
        }

        const processIds = new Set();

        for (const item of results) {
            if (
                !Number.isInteger(item.process_id) ||
                item.process_id <= 0 ||
                !Number.isInteger(item.completion_time) ||
                item.completion_time < 0 ||
                !Number.isInteger(item.turnaround_time) ||
                item.turnaround_time < 0 ||
                !Number.isInteger(item.waiting_time) ||
                item.waiting_time < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid process result data."
                });
            }

            if (processIds.has(item.process_id)) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate process IDs are not allowed."
                });
            }

            processIds.add(item.process_id);
        }

        // 6. Get a database connection
        connection = await pool.getConnection();

        // Start transaction
        await connection.beginTransaction();

        // 7. Check whether the process set exists
        const [sets] = await connection.query(
            "SELECT process_set_id FROM process_sets WHERE process_set_id = ?",
            [process_set_id]
        );

        if (sets.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Process set not found."
            });
        }

        // 8. Check that submitted processes belong to this process set
        const [processRows] = await connection.query(
            "SELECT process_id FROM processes WHERE process_set_id = ?",
            [process_set_id]
        );

        const savedProcessIds = processRows.map(
            (process) => process.process_id
        );

        const submittedProcessIds = [...processIds];

        const allProcessesMatch =
            savedProcessIds.length === submittedProcessIds.length &&
            savedProcessIds.every((id) => processIds.has(id));

        if (!allProcessesMatch) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Results must contain every process from the selected process set."
            });
        }

        // 9. Insert scheduling run
        const [runResult] = await connection.query(
            `INSERT INTO scheduling_runs
            (
                process_set_id,
                algorithm,
                time_quantum,
                average_waiting_time,
                average_turnaround_time
            )
            VALUES (?, ?, ?, ?, ?)`,
            [
                process_set_id,
                algorithm,
                time_quantum,
                average_waiting_time,
                average_turnaround_time
            ]
        );

        const runId = runResult.insertId;

        // 10. Insert individual process results
        for (const item of results) {
            await connection.query(
                `INSERT INTO scheduling_results
                (
                    run_id,
                    process_id,
                    completion_time,
                    turnaround_time,
                    waiting_time
                )
                VALUES (?, ?, ?, ?, ?)`,
                [
                    runId,
                    item.process_id,
                    item.completion_time,
                    item.turnaround_time,
                    item.waiting_time
                ]
            );
        }

        // 11. Save all changes together
        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Scheduling run saved successfully!",
            data: {
                run_id: runId,
                process_set_id,
                algorithm,
                time_quantum,
                average_waiting_time,
                average_turnaround_time,
                results_count: results.length
            }
        });

    } catch (error) {
        // Undo database changes if something fails
        if (connection) {
            await connection.rollback();
        }

        console.error("Save scheduling run error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to save scheduling run."
        });

    } finally {
        // Return connection to the pool
        if (connection) {
            connection.release();
        }
    }
};

module.exports = {
    saveSchedulingRun
};