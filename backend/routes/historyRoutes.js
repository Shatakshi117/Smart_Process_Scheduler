//routes/historyRoutes.js


const express = require("express");
const router = express.Router();

const {
    getAllHistory,
    getHistoryById,
    getHistoryResults
} = require("../controllers/historyController");

router.get("/", getAllHistory);
router.get("/:runId", getHistoryById);
router.get("/:runId/results", getHistoryResults);

module.exports = router;