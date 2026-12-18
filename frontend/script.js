
//script.js

// ==========================================
// 1. API CONFIGURATION
// ==========================================

const API_BASE_URL = "/api";

// The currently selected process set in this browser session.
let activeProcessSetId = localStorage.getItem("activeProcessSetId");


// ==========================================
// 2. COMMON API FUNCTION
// ==========================================

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.message || `Request failed with status ${response.status}.`
        );
    }

    return result.data;
}


// ==========================================
// 3. DAY AND NIGHT MODE
// ==========================================

const dayButton = document.getElementById("theme-day");
const nightButton = document.getElementById("theme-night");

dayButton.addEventListener("click", function () {

    document.body.removeAttribute("data-theme");

    dayButton.classList.add("active");
    nightButton.classList.remove("active");

});

nightButton.addEventListener("click", function () {

    document.body.setAttribute("data-theme", "dark");

    nightButton.classList.add("active");
    dayButton.classList.remove("active");

});


// ==========================================
// 4. NAVIGATION
// ==========================================

const navLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page-section");

function showPage(pageId) {

    pages.forEach(function (page) {
        page.classList.remove("active");
    });

    navLinks.forEach(function (link) {
        link.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    const selectedLink = document.querySelector(
        `[data-page="${pageId}"]`
    );

    if (selectedLink) {
        selectedLink.classList.add("active");
    }

    // Refresh history whenever the History page is opened.
    if (pageId === "history") {
        loadHistory();
    }

}

navLinks.forEach(function (link) {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        showPage(this.getAttribute("data-page"));

    });

});


// ==========================================
// 5. GET STARTED BUTTON
// ==========================================

document.getElementById("start-btn").addEventListener("click", function () {

    showPage("process-input");

});


// ==========================================
// 6. ALGORITHM SELECTION
// ==========================================

const algorithmSelect = document.getElementById("algorithm");

const priorityField = document.getElementById("priority-field");

const timeQuantum = document.getElementById("time-quantum");

const priorityInput = document.getElementById("priority");

const quantumInput = document.getElementById("quantum");

function updateFields() {

    priorityField.style.display = "none";
    timeQuantum.style.display = "none";

    priorityInput.required = false;
    quantumInput.required = false;

    if (algorithmSelect.value === "priority") {

        priorityField.style.display = "flex";
        priorityInput.required = true;

    }

    if (algorithmSelect.value === "round-robin") {

        timeQuantum.style.display = "flex";
        quantumInput.required = true;

    }

}

algorithmSelect.addEventListener("change", function () {

    updateFields();

    // Do not clear processes when the algorithm changes.
    statusMessage.textContent =
        "Algorithm changed. Your existing processes are preserved.";

});

updateFields();


// ==========================================
// 7. PROCESS ELEMENTS AND STATE
// ==========================================

const processForm = document.getElementById("process-form");

const processList = document.getElementById("process-list");

const statusMessage = document.getElementById("status-message");

let processes = [];


// ==========================================
// 8. STATUS MESSAGE
// ==========================================

function showStatus(message) {

    statusMessage.textContent = message;

}


// ==========================================
// 9. CLEAR PROCESS INPUT FIELDS
// ==========================================

function clearProcessForm() {

    document.getElementById("pid").value = "";
    document.getElementById("at").value = "";
    document.getElementById("bt").value = "";
    priorityInput.value = "";

    // Do not reset the selected algorithm or time quantum.

}


// ==========================================
// 10. CREATE A PROCESS SET
// ==========================================

async function createProcessSet() {

    const now = new Date();

    const setName = `Experiment ${now.toLocaleString()}`;

    const data = await apiRequest("/process-sets", {
        method: "POST",
        body: JSON.stringify({
            set_name: setName
        })
    });

    const newSetId = data.process_set_id;

    if (!newSetId) {
        throw new Error("The server did not return a process set ID.");
    }

    activeProcessSetId = String(newSetId);

    localStorage.setItem("activeProcessSetId", activeProcessSetId);

    return activeProcessSetId;

}


// ==========================================
// 11. GET OR CREATE ACTIVE PROCESS SET
// ==========================================

async function getActiveProcessSet() {

    if (activeProcessSetId) {

        try {

            await apiRequest(`/process-sets/${activeProcessSetId}`);

            return activeProcessSetId;

        } catch (error) {

            // The saved process set may have been deleted.
            activeProcessSetId = null;

            localStorage.removeItem("activeProcessSetId");

        }

    }

    return await createProcessSet();

}


// ==========================================
// 12. LOAD PROCESSES FROM DATABASE
// ==========================================

async function loadProcesses() {

    if (!activeProcessSetId) {

        processes = [];
        displayProcesses();

        return;

    }

    const data = await apiRequest(
        `/processes?process_set_id=${activeProcessSetId}`
    );

    processes = Array.isArray(data) ? data : [];

    displayProcesses();

}


// ==========================================
// 13. ADD PROCESS
// ==========================================

processForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    try {

        if (!algorithmSelect.value) {

            showStatus("Please select a scheduling algorithm first.");

            algorithmSelect.focus();
            return;

        }

        const pid = document.getElementById("pid").value.trim();

        const at = Number(document.getElementById("at").value);

        const bt = Number(document.getElementById("bt").value);

        // Backend requires a positive integer priority.
        // Use 1 when Priority Scheduling is not selected.
        let priority = 1;

        if (algorithmSelect.value === "priority") {
            priority = Number(priorityInput.value);
        }

        // Validate process name.
        if (!pid) {

            showStatus("Please enter a Process ID.");
            return;

        }

        // Arrival time must be a non-negative integer.
        if (!Number.isInteger(at) || at < 0) {

            showStatus("Arrival time must be a non-negative integer.");
            return;

        }

        // Burst time must be a positive integer.
        if (!Number.isInteger(bt) || bt < 1) {

            showStatus("Burst time must be a positive integer.");
            return;

        }

        // Priority must be a positive integer.
        if (!Number.isInteger(priority) || priority < 1) {

            showStatus("Priority must be a positive integer.");
            return;

        }

        // Check duplicate process names.
        const alreadyExists = processes.some(function (process) {

            return process.process_name.toLowerCase() === pid.toLowerCase();

        });

        if (alreadyExists) {

            showStatus("This Process ID already exists.");
            return;

        }

        // Create a process set if this is the first process.
        const processSetId = await getActiveProcessSet();

        // Send process data to the backend.
        await apiRequest("/processes", {

            method: "POST",

            body: JSON.stringify({

                process_set_id: Number(processSetId),

                process_name: pid,

                arrival_time: at,

                burst_time: bt,

                priority: priority

            })

        });

        // Retrieve the updated list from MySQL.
        await loadProcesses();

        clearProcessForm();

        showStatus("Process added and saved successfully.");

    } catch (error) {

        showStatus(error.message);

    }

});


// ==========================================
// 14. DISPLAY PROCESSES IN TABLE
// ==========================================

function displayProcesses() {

    processList.innerHTML = "";

    if (processes.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 5;

        cell.textContent = "No processes added yet.";

        row.appendChild(cell);

        processList.appendChild(row);

        return;

    }

    processes.forEach(function (process) {

        const row = document.createElement("tr");

        const pidCell = document.createElement("td");

        pidCell.textContent = process.process_name;

        const atCell = document.createElement("td");

        atCell.textContent = process.arrival_time;

        const btCell = document.createElement("td");

        btCell.textContent = process.burst_time;

        const priorityCell = document.createElement("td");

        priorityCell.textContent =
            algorithmSelect.value === "priority"
                ? process.priority
                : "-";

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";

        deleteButton.type = "button";

        deleteButton.setAttribute(
            "data-process-id",
            process.process_id
        );

        actionCell.appendChild(deleteButton);

        row.appendChild(pidCell);
        row.appendChild(atCell);
        row.appendChild(btCell);
        row.appendChild(priorityCell);
        row.appendChild(actionCell);

        processList.appendChild(row);

    });

}


// ==========================================
// 15. DELETE PROCESS
// ==========================================

processList.addEventListener("click", async function (event) {

    if (!event.target.classList.contains("delete-btn")) {
        return;
    }

    const processId = event.target.getAttribute("data-process-id");

    try {

        await apiRequest(`/processes/${processId}`, {
            method: "DELETE"
        });

        await loadProcesses();

        showStatus("Process deleted successfully.");

    } catch (error) {

        // For example, backend may reject deletion
        // if this process is already used in saved history.
        showStatus(error.message);

    }

});


// ==========================================
// 16. RUN SCHEDULING
// ==========================================

document.getElementById("run-scheduling-btn").addEventListener(
    "click",
    function () {

        if (!algorithmSelect.value) {

            showStatus("Please select a scheduling algorithm first.");

            algorithmSelect.focus();
            return;

        }

        if (processes.length === 0) {

            showStatus("Please add processes first.");

            return;

        }

        if (
            algorithmSelect.value === "round-robin"
        ) {

            const quantum = Number(quantumInput.value);

            if (!Number.isInteger(quantum) || quantum < 1) {

                showStatus("Please enter a valid time quantum.");

                quantumInput.focus();
                return;

            }

        }

        // The scheduling engine has not been integrated yet.
        // Do not send incomplete or fabricated scheduling results.

        showStatus(
            "Your process data is saved. Scheduling calculations will be available after the scheduling engine is integrated."
        );

    }
);


// ==========================================
// 17. LOAD SCHEDULING HISTORY
// ==========================================

const historyList = document.getElementById("history-list");

async function loadHistory() {

    historyList.innerHTML = "";

    try {

        const data = await apiRequest("/history");

        const history = Array.isArray(data) ? data : [];

        if (history.length === 0) {

            const row = document.createElement("tr");

            const cell = document.createElement("td");

            cell.colSpan = 5;

            cell.textContent = "No scheduling history available.";

            row.appendChild(cell);

            historyList.appendChild(row);

            return;

        }

        history.forEach(function (run) {

            const row = document.createElement("tr");

            const values = [

                run.run_id,

                run.algorithm,

                run.process_count ?? "-",

                run.average_waiting_time,

                run.average_turnaround_time

            ];

            values.forEach(function (value) {

                const cell = document.createElement("td");

                cell.textContent = value ?? "-";

                row.appendChild(cell);

            });

            historyList.appendChild(row);

        });

    } catch (error) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 5;

        cell.textContent = `Unable to load history: ${error.message}`;

        row.appendChild(cell);

        historyList.appendChild(row);

    }

}


// ==========================================
// 18. INITIALIZE APPLICATION
// ==========================================

async function initializeApplication() {

    displayProcesses();

    try {

        // Restore the previously selected process set, if available.
        if (activeProcessSetId) {

            try {

                await apiRequest(`/process-sets/${activeProcessSetId}`);

                await loadProcesses();

                showStatus("Previous process set restored.");

            } catch (error) {

                activeProcessSetId = null;

                localStorage.removeItem("activeProcessSetId");

                processes = [];

                displayProcesses();

            }

        }

        // Load previously saved scheduling history.
        await loadHistory();

    } catch (error) {

        showStatus(`Unable to initialize application: ${error.message}`);

    }

}

initializeApplication();