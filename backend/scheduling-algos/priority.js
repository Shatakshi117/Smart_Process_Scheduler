// Priority Scheduling - Non-Preemptive
// Rule: a smaller priority number means a higher priority.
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
        if (!Number.isInteger(p.priority)) throw new Error("Priority is required and must be an integer.");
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
        return { pid: p.pid, at: p.at, bt: p.bt, priority: p.priority, ct, tat, wt };
    });
    return { results, gantt, avgWT: Number((totalWT / processes.length).toFixed(2)), avgTAT: Number((totalTAT / processes.length).toFixed(2)) };
}
function priorityScheduling(processes) {
    validate(processes);
    const jobs = processes.map((p, index) => ({ ...p, inputOrder: index }));
    const done = new Array(jobs.length).fill(false);
    const completionTimes = {}, gantt = [];
    let time = 0, completed = 0;
    while (completed < jobs.length) {
        let selected = -1;
        for (let i = 0; i < jobs.length; i++) {
            if (!done[i] && jobs[i].at <= time) {
                if (selected === -1 || jobs[i].priority < jobs[selected].priority ||
                    (jobs[i].priority === jobs[selected].priority && (jobs[i].at < jobs[selected].at ||
                    (jobs[i].at === jobs[selected].at && jobs[i].inputOrder < jobs[selected].inputOrder)))) selected = i;
            }
        }
        if (selected === -1) {
            let nextArrival = Infinity;
            for (let i = 0; i < jobs.length; i++) if (!done[i]) nextArrival = Math.min(nextArrival, jobs[i].at);
            addSegment(gantt, "IDLE", time, nextArrival); time = nextArrival; continue;
        }
        const p = jobs[selected], start = time;
        time += p.bt;
        addSegment(gantt, p.pid, start, time);
        completionTimes[p.pid] = time;
        done[selected] = true; completed++;
    }
    return makeOutput(processes, completionTimes, gantt);
}
module.exports = priorityScheduling;
