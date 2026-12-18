//routes/processSetRoutes.js

const express = require("express");

const router = express.Router();

const {
    createProcessSet,
    getAllProcessSets,
    getProcessSetById,
    updateProcessSet,
    deleteProcessSet
} = require("../controllers/processSetController");

// POST - Create a process set
router.post("/", createProcessSet);

// GET - Retrieve all process sets
router.get("/", getAllProcessSets);

//Get - retrieve a process by its process set id //
router.get("/:id", getProcessSetById);

//PUT - update a existing process set
router.put("/:id", updateProcessSet);

//delete - delete a process set
router.delete("/:id", deleteProcessSet);

module.exports = router;