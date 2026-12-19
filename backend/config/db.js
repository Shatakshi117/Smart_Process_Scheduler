//config/db.js

const mysql = require("mysql2/promise");
const path = require("path");

// Load environment variables from backend/.env
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

// Create a connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    allowPublicKeyRetrieval: true
});

// Export the pool
module.exports = pool;