//server.js

const path = require("path");
const pool = require("./config/db");
const cors = require("cors");

// 1. Import Express
const express = require("express");

//imports the router 
const processRoutes = require("./routes/processRoutes");

const processSetRoutes = require("./routes/processSetRoutes");

//import of historyRoutes
const historyRoutes = require("./routes/historyRoutes");

//import of schedulingRoutes
const schedulingRoutes = require("./routes/schedulingRoutes");

// 2. Create Express application
const app = express();

// 3. Define port
const PORT = 5000;

// 4. Middleware
app.use(cors({
    origin: "http://127.0.0.1:5500"
}));


app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/api/processes", processRoutes);
app.use("/api/process-sets", processSetRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/scheduling", schedulingRoutes);

// // 5. Create a test route
// app.get("/", (req, res) => {
//     res.send("Smart Process Scheduler Backend is running!");
// });

//Health check api endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Smart Process Scheduler API is working!"
    });
});

// Test MySQL database connection
app.get("/api/db-health", async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT DATABASE() AS databaseName"
        );

        res.status(200).json({
            success: true,
            message: "Database connected successfully!",
            database: rows[0].databaseName
        });

    } catch (error) {
        console.error("Database connection error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// 6. Start the server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});