require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static("public"));

// MySQL connection
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    waitForConnections: true,
    connectionLimit: 10
});;

// Create tasks table
async function initializeDatabase() {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            priority ENUM('Low', 'Medium', 'High') DEFAULT 'Low',
            status ENUM('Pending', 'Completed') DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    console.log("MySQL database connected successfully!");
}

// Get all tasks
app.get("/api/tasks", async (req, res) => {
    try {
        const [tasks] = await db.execute(
            "SELECT * FROM tasks ORDER BY id DESC"
        );
        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch tasks" });
    }
});

// Add a task
app.post("/api/tasks", async (req, res) => {
    try {
        const { title, description, priority } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ message: "Task title is required" });
        }

        const [result] = await db.execute(
            "INSERT INTO tasks (title, description, priority) VALUES (?, ?, ?)",
            [title.trim(), description || "", priority || "Low"]
        );

        res.status(201).json({
            id: result.insertId,
            title,
            description,
            priority,
            status: "Pending"
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to add task" });
    }
});

// Update a task
app.put("/api/tasks/:id", async (req, res) => {
    try {
        const { title, description, priority, status } = req.body;

        // Allow status-only updates (Complete button)
        if (status !== undefined && title === undefined) {
            if (!["Pending", "Completed"].includes(status)) {
                return res.status(400).json({
                    message: "Invalid status"
                });
            }

            const [result] = await db.execute(
                "UPDATE tasks SET status = ? WHERE id = ?",
                [status, req.params.id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Task not found"
                });
            }

            return res.json({
                message: "Task status updated successfully"
            });
        }

        // Allow full task updates
        if (!title || !["Low", "Medium", "High"].includes(priority) ||
            !["Pending", "Completed"].includes(status)) {
            return res.status(400).json({
                message: "Invalid title, priority, or status"
            });
        }

        const [result] = await db.execute(
            `UPDATE tasks
             SET title = ?, description = ?, priority = ?, status = ?
             WHERE id = ?`,
            [title, description || "", priority, status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.json({
            message: "Task updated successfully"
        });

    } catch (error) {
        console.error("Update task error:", error);
        res.status(500).json({
            message: "Failed to update task"
        });
    }
});// Delete a task
app.delete("/api/tasks/:id", async (req, res) => {
    try {
        const [result] = await db.execute(
            "DELETE FROM tasks WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.json({ message: "Task deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete task" });
    }
});
// Start server after database connection
async function startServer() {
    try {
        await initializeDatabase();

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
}

// Start server only when this file is executed directly
if (require.main === module) {
    startServer();
}

// Export app for automated testing
module.exports = { app, db, initializeDatabase };
