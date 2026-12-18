//processRoutes.js

const express = require("express");

const router = express.Router();

//7. Post API - to recive process details by backend 

router.post("/", (req, res) => {

    // 1. Get data from the request
    const processData = req.body;

    // 2. Check whether the request body is valid
    if (
        !processData ||
        typeof processData !== "object" ||
        Array.isArray(processData)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid request body."
        });
    }

    // 3. Extract individual process details
    const { processId, arrivalTime, burstTime, priority } = processData;

    // 4. Validate Process ID
    if (typeof processId !== "string" || processId.trim() === "") {
        return res.status(400).json({
            success: false,
            message: "Process ID must be a non-empty string."
        });
    }

    // 5. Validate Arrival Time
    if (!Number.isInteger(arrivalTime) || arrivalTime < 0) {
        return res.status(400).json({
            success: false,
            message: "Arrival time must be a non-negative integer."
        });
    }

    // 6. Validate Burst Time
    if (!Number.isInteger(burstTime) || burstTime <= 0) {
        return res.status(400).json({
            success: false,
            message: "Burst time must be a positive integer."
        });
    }

    // 7. Validate Priority
    if (!Number.isInteger(priority) || priority <= 0) {
        return res.status(400).json({
            success: false,
            message: "Priority must be a positive integer."
        });
    }

    // 8. Send success response
    res.status(200).json({
        success: true,
        message: "Valid process data received!",
        data: processData
    });

});
module.exports = router;

