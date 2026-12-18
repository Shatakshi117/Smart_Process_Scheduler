// Round Robin - Preemptive
// Usage: roundRobin(processes, quantum). Quantum must be a positive integer.
function validate(processes) {
    if (!Array.isArray(processes) || processes.length === 0) throw new Error("Enter at least one process.");
    if (processes.length > 20) throw new Error("Maximum 20 processes are allowed.");
    const ids = new Set();
    processes.forEach(p => {
        if (typeof p.pid !== "string" || !p.pid.trim()) throw new Error("Invalid PID.");
        if (ids.has(p.pid)) throw new Error("Duplicate PID: " + p.pid);
        ids.add(p.pid);
        if (!Number.isInteger(p.at) || p.at < 0) throw new Error("Arrival time must be a non-negative integer.");
        if (!Number.isInteger(p.bt) || p.bt <= 0) throw new Error("Burst time must be a positive integer.");
    });
}
function addSegment(gantt, pid, start, end) {
    if (end <= start) return;
    const last = gantt[gantt.length - 1];
    if (last && last.pid === pid && last.end === start) last.end = end;
    else gantt.push({ pid, start, end });
}
function makeOutput(processes, completionTimes, gantt) {
    let totalWT = 0, totalTAT = 0;
    const results = processes.map(p => {
        const ct = completionTimes[p.pid], tat = ct - p.at, wt = tat - p.bt;
        totalWT += wt; totalTAT += tat;
        return { pid: p.pid, at: p.at, bt: p.bt, ct, tat, wt };
    });
    return { results, gantt, avgWT: Number((totalWT / processes.length).toFixed(2)), avgTAT: Number((totalTAT / processes.length).toFixed(2)) };
}
function roundRobin(processes, quantum) {
    validate(processes);
    if (!Number.isInteger(quantum) || quantum <= 0) throw new Error("Time quantum must be a positive integer.");
    const jobs = processes.map((p, index) => ({ ...p, inputOrder: index }));
    jobs.sort((a, b) => a.at - b.at || a.inputOrder - b.inputOrder);
    const remaining = jobs.map(p => p.bt);
    const completionTimes = {}, gantt = [], queue = [];
    let time = 0, completed = 0, nextProcess = 0;
    while (completed < jobs.length) {
        while (nextProcess < jobs.length && jobs[nextProcess].at <= time) queue.push(nextProcess++);
        if (queue.length === 0) {
            const nextArrival = jobs[nextProcess].at;
            addSegment(gantt, "IDLE", time, nextArrival);
            time = nextArrival;
            continue;
        }
        const index = queue.shift(), p = jobs[index], start = time;
        const runTime = Math.min(quantum, remaining[index]);
        time += runTime;
        remaining[index] -= runTime;
        addSegment(gantt, p.pid, start, time);
        while (nextProcess < jobs.length && jobs[nextProcess].at <= time) queue.push(nextProcess++);
        if (remaining[index] > 0) queue.push(index);
        else { completionTimes[p.pid] = time; completed++; }
    }
    return makeOutput(processes, completionTimes, gantt);
}
module.exports = roundRobin;
