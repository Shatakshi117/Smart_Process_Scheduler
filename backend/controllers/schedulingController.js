
const pool = require("../config/db");

// Import all four scheduling algorithms
const fcfs = require("../scheduling-algos/fcfs");
const sjf = require("../scheduling-algos/sjf");
const priorityScheduling = require("../scheduling-algos/priority");
const roundRobin = require("../scheduling-algos/roundRobin");

// POST /api/scheduling/run
const saveSchedulingRun = async (req, res) => {
    let connection;

    try {
        const {
            process_set_id,
            algorithm,
            time_quantum
        } = req.body;

        // 1. Validate process set ID
        if (
            !Number.isInteger(process_set_id) ||
            process_set_id <= 0
        ) {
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
            if (
                !Number.isInteger(time_quantum) ||
                time_quantum <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Round Robin requires a positive time quantum."
                });
            }
        } else if (
            time_quantum !== undefined &&
            time_quantum !== null
        ) {
            return res.status(400).json({
                success: false,
                message: "Time quantum must be null for this algorithm."
            });
        }

        const quantum =
            algorithm === "ROUND_ROBIN" ? time_quantum : null;

        // 4. Get database connection
        connection = await pool.getConnection();

        await connection.beginTransaction();

        // 5. Check whether process set exists
        const [sets] = await connection.query(
            `SELECT process_set_id
             FROM process_sets
             WHERE process_set_id = ?`,
            [process_set_id]
        );

        if (sets.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Process set not found."
            });
        }

        // 6. Fetch processes from database
        const [processRows] = await connection.query(
            `SELECT
                process_id,
                process_name,
                arrival_time,
                burst_time,
                priority
             FROM processes
             WHERE process_set_id = ?
             ORDER BY process_id ASC`,
            [process_set_id]
        );

        if (processRows.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "No processes found in this process set."
            });
        }

        if (processRows.length > 20) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Maximum 20 processes are allowed."
            });
        }

        // 7. Convert database fields into algorithm input
        const processes = processRows.map(process => ({
        pid: String(process.process_id),
        at: process.arrival_time,
        bt: process.burst_time,
        priority: process.priority
        }));

        // 8. Execute selected scheduling algorithm
        let schedulingResult;

        switch (algorithm) {
            case "FCFS":
                schedulingResult = fcfs(processes);
                break;

            case "SJF":
                schedulingResult = sjf(processes);
                break;

            case "PRIORITY":
                schedulingResult = priorityScheduling(processes);
                break;

            case "ROUND_ROBIN":
                schedulingResult = roundRobin(
                    processes,
                    quantum
                );
                break;
        }

        const {
            results,
            gantt,
            avgWT,
            avgTAT
        } = schedulingResult;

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
                quantum,
                avgWT,
                avgTAT
            ]
        );

        const runId = runResult.insertId;

        // 10. Insert process-wise results
       
        // 10. Insert process-wise results
        for (const item of results) {
            const process = processRows.find(
                p => String(p.process_id) === String(item.pid)
            );

            await connection.query(
                `INSERT INTO scheduling_results
                (
                    run_id,
                    process_id,
                    process_name,
                    completion_time,
                    turnaround_time,
                    waiting_time
                )
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    runId,
                    Number(item.pid),
                    process.process_name,
                    item.ct,
                    item.tat,
                    item.wt
                ]
            );
        }

        // 11. Commit database transaction
        await connection.commit();

        // 12. Prepare results for frontend
        const processMap = new Map(
            processRows.map(p => [String(p.process_id), p])
        );

        const formattedResults = results.map(item => {
            const process = processMap.get(item.pid);

            return {
                process_id: item.pid,
                process_name: process.process_name,
                arrival_time: item.at,
                burst_time: item.bt,
                priority: process.priority,
                completion_time: item.ct,
                turnaround_time: item.tat,
                waiting_time: item.wt
            };
        });

        // Add process names to Gantt segments
        const formattedGantt = gantt.map(segment => ({
            ...segment,
            process_name:
                segment.pid === null
                    ? "Idle"
                    : processMap.get(segment.pid)?.process_name
        }));

        // 13. Send response to frontend
        return res.status(201).json({
            success: true,
            message: "Scheduling completed and saved successfully!",

            data: {
                run_id: runId,
                process_set_id,
                algorithm,
                time_quantum: quantum,

                average_waiting_time: avgWT,
                average_turnaround_time: avgTAT,

                results: formattedResults,
                gantt: formattedGantt
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(
            "Scheduling error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Scheduling failed.",
            error: error.message
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

module.exports = {
    saveSchedulingRun
};
