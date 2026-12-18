//routes/schedulingRoutes.js


const express = require("express");
const router = express.Router();

const {
    saveSchedulingRun
} = require("../controllers/schedulingController");

// POST - Save scheduling run and its results
router.post("/run", saveSchedulingRun);

module.exports = router;