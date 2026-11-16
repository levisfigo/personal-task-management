
const taskForm = document.getElementById("taskForm");
const tasksContainer = document.getElementById("tasksContainer");

async function loadTasks() {
    const response = await fetch("/api/tasks");
    const tasks = await response.json();

    tasksContainer.innerHTML = "";

    if (tasks.length === 0) {
        tasksContainer.innerHTML = "<p>No tasks available.</p>";
    }

    tasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task-item";

        div.innerHTML = `
            <h3>${task.title}</h3>
            <p>${task.description || "No description"}</p>
            <p>Priority: ${task.priority}</p>
            <p>Status: ${task.status}</p>

            <button onclick="completeTask(${task.id})">
                Complete
            </button>

            <button onclick="deleteTask(${task.id})">
                Delete
            </button>
        `;

        tasksContainer.appendChild(div);
    });

    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("pendingTasks").textContent =
        tasks.filter(t => t.status === "Pending").length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(t => t.status === "Completed").length;
}

// Add task
taskForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value;
    const description = document.getElementById("taskDescription").value;
    const priority = document.getElementById("taskPriority").value;

    await fetch("/api/tasks", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ title, description, priority })
    });

    taskForm.reset();
    loadTasks();
});

// Complete task
async function completeTask(id) {
    await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: "Completed" })
    });

    loadTasks();
}

// Delete task
async function deleteTask(id) {
    await fetch(`/api/tasks/${id}`, {
        method: "DELETE"
    });

    loadTasks();
}

// Load tasks when page opens
loadTasks();
