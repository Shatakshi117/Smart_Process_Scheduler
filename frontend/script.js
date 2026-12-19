
//script.js

// ==========================================
// 1. API CONFIGURATION
// ==========================================

const API_BASE_URL = "http://localhost:5000/api";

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



const pidInput = document.getElementById("pid");
const pidError = document.getElementById("pid-error");

function showPidError(message) {
    pidError.textContent = message;
    pidInput.setAttribute("aria-invalid", "true");
    pidInput.focus();
}

function clearPidError() {
    pidError.textContent = "";
    pidInput.removeAttribute("aria-invalid");
}

pidInput.addEventListener("input", clearPidError);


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
        showPidError("This Process ID already exists. Please enter a unique Process ID.");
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


// ==========================================
// 16. RUN SCHEDULING
// ==========================================

document.getElementById("run-scheduling-btn").addEventListener(
    "click",
    async function () {

        if (!algorithmSelect.value) {
            showStatus("Please select a scheduling algorithm first.");
            algorithmSelect.focus();
            return;
        }

        if (processes.length === 0) {
            showStatus("Please add processes first.");
            return;
        }

        if (!activeProcessSetId) {
            showStatus("No active process set found.");
            return;
        }

        let quantum = null;

        if (algorithmSelect.value === "round-robin") {
            quantum = Number(quantumInput.value);

            if (!Number.isInteger(quantum) || quantum <= 0) {
                showStatus("Please enter a valid time quantum.");
                quantumInput.focus();
                return;
            }
        }

        // Convert frontend algorithm value to backend format
        const algorithmMap = {
            "fcfs": "FCFS",
            "sjf": "SJF",
            "priority": "PRIORITY",
            "round-robin": "ROUND_ROBIN"
        };

        const selectedAlgorithm = algorithmMap[algorithmSelect.value];

        const button = document.getElementById("run-scheduling-btn");

        button.disabled = true;
        button.textContent = "Calculating...";

        try {

            showStatus("Running scheduling algorithm...");

            // Send request to backend
            const data = await apiRequest("/scheduling/run", {
                method: "POST",

                body: JSON.stringify({
                    process_set_id: Number(activeProcessSetId),
                    algorithm: selectedAlgorithm,
                    time_quantum: quantum
                })
            });

            // Display process-wise results
            const resultsList = document.getElementById("results-list");

            resultsList.innerHTML = "";

            data.results.forEach(function (process) {

                const row = document.createElement("tr");

                const values = [
                    process.process_name,
                    process.arrival_time,
                    process.burst_time,
                    process.completion_time,
                    process.turnaround_time,
                    process.waiting_time
                ];

                values.forEach(function (value) {

                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);

                });

                resultsList.appendChild(row);

            });

            // Display average performance
            document.getElementById("avg-waiting-time").textContent =
                Number(data.average_waiting_time).toFixed(2);

            document.getElementById("avg-turnaround-time").textContent =
                Number(data.average_turnaround_time).toFixed(2);

            
// Display proportional Gantt chart
const ganttChart = document.getElementById("gantt-chart");

ganttChart.innerHTML = "";

const totalTime = Math.max(
    ...data.gantt.map(segment => Number(segment.end)),
    0
);

if (totalTime > 0) {

    // Main timeline
    const timeline = document.createElement("div");
    timeline.className = "gantt-timeline";

    // Process blocks
    const track = document.createElement("div");
    track.className = "gantt-track";

    const colors = [
        "#258b91",
        "#347bc0",
        "#d66a35",
        "#6536a5",
        "#299b69",
        "#b34b80",
        "#7772bd"
    ];

    data.gantt.forEach(function (segment, index) {

        const duration = Number(segment.end) - Number(segment.start);

        const block = document.createElement("div");

        block.className = "gantt-block";

        block.style.flex = `${duration} 0 0%`;

        block.style.backgroundColor =
            segment.process_name === "Idle"
                ? "#999999"
                : colors[index % colors.length];

        block.textContent = segment.process_name;

        block.title =
            `${segment.process_name}: ${segment.start} - ${segment.end}`;

        track.appendChild(block);

    });

    // Timeline axis
    const axis = document.createElement("div");
    axis.className = "gantt-axis";

    data.gantt.forEach(function (segment, index) {

        const tick = document.createElement("span");

        tick.className = "gantt-tick";

        const position =
            (Number(segment.start) / totalTime) * 100;

        tick.style.left = `${position}%`;
        tick.textContent = segment.start;

        if (index === 0) {
            tick.classList.add("first-tick");
        }

        axis.appendChild(tick);

    });

    // Final completion time
    const finalTick = document.createElement("span");

    finalTick.className = "gantt-tick last-tick";
    finalTick.style.left = "100%";
    finalTick.textContent = data.gantt[data.gantt.length - 1].end;

    axis.appendChild(finalTick);

    timeline.appendChild(track);
    timeline.appendChild(axis);

    ganttChart.appendChild(timeline);

} else {

    ganttChart.textContent = "No Gantt chart data available.";

}


            // Display recommendation based on this run's waiting time
            document.getElementById("best-algorithm").textContent =
                `${data.algorithm} completed successfully. ` +
                `Average Waiting Time: ${Number(data.average_waiting_time).toFixed(2)}, ` +
                `Average Turnaround Time: ${Number(data.average_turnaround_time).toFixed(2)}.`;

            // Navigate to Results page
            showPage("results");

            showStatus(
                `${data.algorithm} scheduling completed and saved successfully!`
            );

            // Refresh saved scheduling history
            await loadHistory();

        } catch (error) {

            showStatus(`Scheduling failed: ${error.message}`);

        } finally {

            button.disabled = false;
            button.textContent = "Run Scheduling";

        }

    }
);


// ==========================================
// 17. COMPARE ALL SCHEDULING ALGORITHMS
// ==========================================

const compareButton = document.getElementById("compare-algorithms-btn");

compareButton.addEventListener("click", async function () {

    // Check whether processes are available.
    if (processes.length === 0) {
        document.getElementById("comparison-status").textContent =
            "Please add processes before comparing algorithms.";
        return;
    }

    if (!activeProcessSetId) {
        document.getElementById("comparison-status").textContent =
            "No active process set found.";
        return;
    }

    // Get Round Robin quantum.
    const quantum = Number(
        document.getElementById("comparison-quantum").value
    );

    if (!Number.isInteger(quantum) || quantum <= 0) {
        document.getElementById("comparison-status").textContent =
            "Please enter a valid positive time quantum.";
        document.getElementById("comparison-quantum").focus();
        return;
    }

    const algorithms = [
        { name: "FCFS", label: "First Come First Serve" },
        { name: "SJF", label: "Shortest Job First" },
        { name: "PRIORITY", label: "Priority Scheduling" },
        { name: "ROUND_ROBIN", label: "Round Robin" }
    ];

    compareButton.disabled = true;
    compareButton.textContent = "Comparing...";

    const comparisonStatus =
        document.getElementById("comparison-status");

    const comparisonList =
        document.getElementById("comparison-list");

    const recommendation =
        document.getElementById("comparison-recommendation");

    try {

        comparisonStatus.textContent =
            "Running all four scheduling algorithms. Please wait...";

        const comparisonResults = [];

        // Run all four algorithms on the same process set.
        for (const algorithm of algorithms) {

            const data = await apiRequest("/scheduling/run", {

                method: "POST",

                body: JSON.stringify({
                    process_set_id: Number(activeProcessSetId),
                    algorithm: algorithm.name,
                    time_quantum:
                        algorithm.name === "ROUND_ROBIN" ? quantum : null
                })

            });

            comparisonResults.push({

                name: algorithm.name,
                label: algorithm.label,
                avgWT: Number(data.average_waiting_time),
                avgTAT: Number(data.average_turnaround_time)

            });

        }

        // Find the minimum average waiting time.
        const minimumWT = Math.min(
            ...comparisonResults.map(result => result.avgWT)
        );

        // Keep algorithms with the lowest average waiting time.
        const waitingTimeWinners = comparisonResults.filter(
            result => Math.abs(result.avgWT - minimumWT) < 0.000001
        );

        // If waiting times are equal, compare average turnaround time.
        const minimumTAT = Math.min(
            ...waitingTimeWinners.map(result => result.avgTAT)
        );

        const bestAlgorithms = waitingTimeWinners.filter(
            result => Math.abs(result.avgTAT - minimumTAT) < 0.000001
        );

        // Display comparison table.
        comparisonList.innerHTML = "";

        comparisonResults.forEach(function (result) {

            const row = document.createElement("tr");

            const isBest = bestAlgorithms.includes(result);

            const algorithmCell = document.createElement("td");

            algorithmCell.textContent = result.label +
                (isBest ? " (Recommended)" : "");

            const waitingCell = document.createElement("td");

            waitingCell.textContent = result.avgWT.toFixed(2);

            const turnaroundCell = document.createElement("td");

            turnaroundCell.textContent = result.avgTAT.toFixed(2);

            row.appendChild(algorithmCell);
            row.appendChild(waitingCell);
            row.appendChild(turnaroundCell);

            comparisonList.appendChild(row);

        });

        // Display recommendation.
        if (bestAlgorithms.length === 1) {

            recommendation.textContent =
                `${bestAlgorithms[0].label} is recommended because it has ` +
                `the lowest average waiting time of ${minimumWT.toFixed(2)}. ` +
                `Average turnaround time: ${minimumTAT.toFixed(2)}.`;

        } else {

            const tiedNames = bestAlgorithms
                .map(result => result.label)
                .join(", ");

            recommendation.textContent =
                `Tie between ${tiedNames}. These algorithms have the same ` +
                `average waiting time (${minimumWT.toFixed(2)}) and ` +
                `average turnaround time (${minimumTAT.toFixed(2)}).`;

        }

        comparisonStatus.textContent =
            "All four algorithms compared successfully!";

        // Each comparison run is saved by the existing backend.
        await loadHistory();

    } catch (error) {

        comparisonStatus.textContent =
            `Comparison failed: ${error.message}`;

    } finally {

        compareButton.disabled = false;
        compareButton.textContent = "Compare All Algorithms";

    }

});


// ==========================================
// 18. LOAD SCHEDULING HISTORY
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
// 19. INITIALIZE APPLICATION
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