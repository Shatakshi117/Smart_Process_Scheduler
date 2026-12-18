//server.js

// 1. Import Express
const express = require("express");

//imports the router 
const processRoutes = require("./routes/processRoutes");

// 2. Create Express application
const app = express();

// 3. Define port
const PORT = 5000;

// 4. Middleware
app.use(express.json());
app.use("/api/processes", processRoutes);

// 5. Create a test route
app.get("/", (req, res) => {
    res.send("Smart Process Scheduler Backend is running!");
});

//Health check api endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Smart Process Scheduler API is working!"
    });
});

// 6. Start the server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

