// Day and Night Mode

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


// Navigation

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

    const selectedLink = document.querySelector('[data-page="' + pageId + '"]');

    if (selectedLink) {
        selectedLink.classList.add("active");
    }

}

navLinks.forEach(function (link) {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        showPage(this.getAttribute("data-page"));

    });

});


// Get Started Button

document.getElementById("start-btn").addEventListener("click", function () {
    showPage("process-input");
});


// Algorithm Selection

const algorithmSelect = document.getElementById("algorithm");
const priorityField = document.getElementById("priority-field");
const timeQuantum = document.getElementById("time-quantum");

function updateFields() {

    priorityField.style.display = "none";
    timeQuantum.style.display = "none";

    document.getElementById("priority").required = false;
    document.getElementById("quantum").required = false;

    if (algorithmSelect.value === "priority") {

        priorityField.style.display = "flex";
        document.getElementById("priority").required = true;

    }

    if (algorithmSelect.value === "round-robin") {

        timeQuantum.style.display = "flex";
        document.getElementById("quantum").required = true;

    }

}

updateFields();


// Process List

let processes = [];

const processForm = document.getElementById("process-form");
const processList = document.getElementById("process-list");
const statusMessage = document.getElementById("status-message");


// Clear Form

function clearProcessForm() {

    processForm.reset();

    document.getElementById("pid").value = "";
    document.getElementById("at").value = "";
    document.getElementById("bt").value = "";
    document.getElementById("priority").value = "";
    document.getElementById("quantum").value = "";

}


// When Algorithm Changes

algorithmSelect.addEventListener("change", function () {

    if (processes.length > 0) {

        processes = [];

        displayProcesses();

        statusMessage.textContent =
            "Process list cleared because the algorithm was changed.";

    }

    clearProcessForm();

    updateFields();

});


// Add Process

processForm.addEventListener("submit", function (event) {

    event.preventDefault();

    if (!algorithmSelect.value) {

        statusMessage.textContent =
            "Please select a scheduling algorithm first.";

        algorithmSelect.focus();
        return;

    }

    const pid = document.getElementById("pid").value.trim();
    const at = Number(document.getElementById("at").value);
    const bt = Number(document.getElementById("bt").value);

    let priority = null;

    if (algorithmSelect.value === "priority") {
        priority = Number(document.getElementById("priority").value);
    }

    const alreadyExists = processes.some(function (process) {
        return process.pid.toLowerCase() === pid.toLowerCase();
    });

    if (alreadyExists) {

        statusMessage.textContent = "This Process ID already exists.";
        return;

    }

    processes.push({
        pid: pid,
        at: at,
        bt: bt,
        priority: priority
    });

    displayProcesses();

    clearProcessForm();

    statusMessage.textContent = "Process added successfully.";

});


// Show Processes in Table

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

    processes.forEach(function (process, index) {

        const row = document.createElement("tr");

        const pidCell = document.createElement("td");
        pidCell.textContent = process.pid;

        const atCell = document.createElement("td");
        atCell.textContent = process.at;

        const btCell = document.createElement("td");
        btCell.textContent = process.bt;

        const priorityCell = document.createElement("td");
        priorityCell.textContent =
            process.priority === null ? "-" : process.priority;

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";
        deleteButton.setAttribute("data-index", index);

        actionCell.appendChild(deleteButton);

        row.appendChild(pidCell);
        row.appendChild(atCell);
        row.appendChild(btCell);
        row.appendChild(priorityCell);
        row.appendChild(actionCell);

        processList.appendChild(row);

    });

}


// Delete Process

processList.addEventListener("click", function (event) {

    if (event.target.classList.contains("delete-btn")) {

        const index = Number(event.target.getAttribute("data-index"));

        processes.splice(index, 1);

        displayProcesses();

        clearProcessForm();

        statusMessage.textContent = "Process deleted successfully.";

    }

});


// Run Scheduling

document.getElementById("run-scheduling-btn").addEventListener("click", function () {

    if (!algorithmSelect.value) {

        statusMessage.textContent =
            "Please select a scheduling algorithm first.";

        algorithmSelect.focus();
        return;

    }

    if (processes.length === 0) {

        statusMessage.textContent = "Please add processes first.";
        return;

    }

    let quantum = null;

    if (algorithmSelect.value === "round-robin") {

        quantum = Number(document.getElementById("quantum").value);

        if (!Number.isInteger(quantum) || quantum < 1) {

            statusMessage.textContent =
                "Please enter a valid time quantum.";

            return;

        }

    }

    statusMessage.textContent =
        "Process data is ready. Backend connection is required for scheduling.";

    console.log("Algorithm:", algorithmSelect.value);
    console.log("Processes:", processes);
    console.log("Time Quantum:", quantum);

});


// Initial Process Table

displayProcesses();