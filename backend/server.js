
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to WebShield API!",
        status: "Server is running"
    });
});

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`WebShield server running on port ${PORT}`);
});

// Health Check API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        project: "WebShield",
        server: "Online",
        database: "Not connected yet"
    });
});
