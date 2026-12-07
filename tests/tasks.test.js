
jest.mock("mysql2/promise", () => ({
    createPool: jest.fn(() => ({
        execute: jest.fn()
    }))
}));

const request = require("supertest");
const { app, db } = require("../server");

describe("Personal Task Management API", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("GET /api/tasks should return all tasks", async () => {
        const mockTasks = [
            { id: 1, title: "Learn Jenkins", status: "Pending" }
        ];

        db.execute.mockResolvedValue([mockTasks]);

        const response = await request(app).get("/api/tasks");

        expect(response.status).toBe(200);
        expect(response.body).toEqual(mockTasks);
    });

    test("POST /api/tasks should create a task", async () => {
        db.execute.mockResolvedValue([{ insertId: 10 }]);

        const response = await request(app)
            .post("/api/tasks")
            .send({
                title: "Test Jenkins pipeline",
                description: "Practice automated testing",
                priority: "High"
            });

        expect(response.status).toBe(201);
        expect(response.body.id).toBe(10);
        expect(response.body.status).toBe("Pending");
    });

    test("POST /api/tasks should reject an empty title", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .send({ title: "   " });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Task title is required");
    });

    test("PUT /api/tasks/:id should update task status", async () => {
        db.execute.mockResolvedValue([{ affectedRows: 1 }]);

        const response = await request(app)
            .put("/api/tasks/1")
            .send({ status: "Completed" });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            "Task status updated successfully"
        );
    });

    test("DELETE /api/tasks/:id should delete a task", async () => {
        db.execute.mockResolvedValue([{ affectedRows: 1 }]);

        const response = await request(app)
            .delete("/api/tasks/1");

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            "Task deleted successfully"
        );
    });

});
