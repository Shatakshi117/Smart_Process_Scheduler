
const fcfs = require("./scheduling-algos/fcfs");
const sjf = require("./scheduling-algos/sjf");
const priorityScheduling = require("./scheduling-algos/priority");
const roundRobin = require("./scheduling-algos/roundRobin");

// Process details for FCFS, SJF and Round Robin
const processes = [
    { pid: "P1", at: 0, bt: 5 },
    { pid: "P2", at: 1, bt: 3 },
    { pid: "P3", at: 2, bt: 2 },
    { pid: "P4", at: 3, bt: 4 }
];

// Process details for Priority Scheduling
const priorityProcesses = [
    { pid: "P1", at: 0, bt: 5, priority: 2 },
    { pid: "P2", at: 1, bt: 3, priority: 1 },
    { pid: "P3", at: 2, bt: 2, priority: 3 },
    { pid: "P4", at: 3, bt: 4, priority: 4 }
];

// 1. FCFS Scheduling
console.log("\n========== FCFS SCHEDULING ==========");
const fcfsResult = fcfs(processes);
console.log("Results:", fcfsResult.results);
console.log("Gantt Chart:", fcfsResult.gantt);
console.log("Average Waiting Time:", fcfsResult.avgWT);
console.log("Average Turnaround Time:", fcfsResult.avgTAT);

// 2. SJF Non-Preemptive Scheduling
console.log("\n========== SJF SCHEDULING ==========");
const sjfResult = sjf(processes);
console.log("Results:", sjfResult.results);
console.log("Gantt Chart:", sjfResult.gantt);
console.log("Average Waiting Time:", sjfResult.avgWT);
console.log("Average Turnaround Time:", sjfResult.avgTAT);

// 3. Priority Non-Preemptive Scheduling
console.log("\n========== PRIORITY SCHEDULING ==========");
const priorityResult = priorityScheduling(priorityProcesses);
console.log("Results:", priorityResult.results);
console.log("Gantt Chart:", priorityResult.gantt);
console.log("Average Waiting Time:", priorityResult.avgWT);
console.log("Average Turnaround Time:", priorityResult.avgTAT);

// 4. Round Robin Scheduling
const quantum = 2;

console.log("\n========== ROUND ROBIN SCHEDULING ==========");
console.log("Time Quantum:", quantum);

const rrResult = roundRobin(processes, quantum);
console.log("Results:", rrResult.results);
console.log("Gantt Chart:", rrResult.gantt);
console.log("Average Waiting Time:", rrResult.avgWT);
console.log("Average Turnaround Time:", rrResult.avgTAT);
