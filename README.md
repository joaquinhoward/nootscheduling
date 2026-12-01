# nootscheduling

CPU Scheduling Simulator for CS 3104N (Operating Systems), built with React and Vite.

## Running it

Requires Node.js 20 or newer.

```bash
npm install     # once
npm run dev     # start the simulator at http://localhost:5173
npm test        # run the algorithm tests
npm run build   # production build in dist/
```

## Algorithms

| Algorithm | File | Status |
|-----------|------|--------|
| First-Come, First-Served (FCFS) | `src/algorithms/fcfs.js` | Done |
| Round Robin (RR) — bonus | `src/algorithms/roundRobin.js` | Done |
| Shortest Job First (SJF) | `src/algorithms/sjf.js` | Done |
| Shortest Remaining Time First (SRTF) | `src/algorithms/srtf.js` | Done |
| Longest Remaining Time First (LRTF) | `src/algorithms/lrtf.js` | Done |
| Longest Job First (LJF) — bonus | `src/algorithms/ljf.js` | Done |
| Multilevel Feedback Queue (MLFQ) — bonus | `src/algorithms/mlfq.js` | Done |
| Multilevel Queue Scheduling (MLQ) | `src/algorithms/mlq.js` | Done |
| Highest Response Ratio Next (HRNN) | `src/algorithms/hrnn.js` | Done |
| Priority Scheduling | `src/algorithms/priority.js` | Done |
| Preemptive Priority — bonus | `src/algorithms/preemptivePriority.js` | Done |

### FCFS

Non-preemptive. Processes run to completion in arrival order. When two processes arrive at the same time, the lower
process number goes first. When no process has arrived yet, the CPU is **Idle** until the next arrival.

### Round Robin

Preemptive, with a user-set time quantum (a whole number of at least 1). The ready queue is first-in, first-out, and
each process runs for the quantum or its remaining time, whichever is shorter.

**Queue ordering on quantum expiration:** processes that arrived **during** the slice join the queue first, then the
preempted process goes to the back, and a process arriving at the **exact moment** the slice ends joins behind it.
Processes arriving at the same time join in lower process number order. When the queue is empty, the CPU is Idle until the next arrival. Each slice is its own block in
the Gantt chart, even when the same process runs again right away.

### SJF

Non-preemptive. Whenever the CPU is free, the arrived process with the **shortest burst time** runs to completion.
Ties on burst time go to the earlier arrival, then to the lower process number. When no process has arrived, the CPU
is **Idle** until the next arrival. (The preemptive version, SRTF, is a separate algorithm.)

### SRTF

Preemptive SJF. The process with the **shortest remaining time** among those that have arrived runs. A new arrival
preempts the current process only when it has a strictly shorter remaining time; ties go to the earlier arrival, then
the lower process number.

### LRTF

Preemptive. The process with the **longest remaining time** among those that have arrived runs. As the running process's
remaining time decreases, a newly arrived or waiting ready process can overtake it; ties go to the earlier arrival, then
the lower process number.

### LJF

Non-preemptive. Whenever the CPU is free, the arrived process with the **longest burst time** runs to completion.
Ties on burst time go to the earlier arrival, then to the lower process number. When no process has arrived, the CPU
is **Idle** until the next arrival. (The preemptive version, LRTF, is a separate algorithm.)

### MLFQ

Three queues. Every process starts in Q1. Q1 is Round Robin with the configurable quantum `q`, Q2 is Round Robin with
quantum `2q`, and Q3 is FCFS. A process that uses its whole quantum without finishing is **demoted** one queue (Q3 is
the bottom). A higher queue always runs first, so a new arrival in Q1 preempts a running Q2 or Q3 process; the
preempted process goes back to the **front** of its own queue and keeps the rest of its quantum. Processes arriving
together enter Q1 in lower process number order, and the CPU is Idle when nothing is ready. Unlike MLQ, processes move
between queues.

Load **MLFQ: demotion and preemption** (arrivals `0 3 4`, bursts `8 1 3`, `q = 2`): P1 runs 0–2 in Q1 and is demoted,
runs 2–3 in Q2 until P2 arrives and preempts it, P2 finishes 3–4, P3 runs 4–6 in Q1 and is demoted, P1 resumes 6–9
(rest of its Q2 quantum) and drops to Q3, P3 runs 9–10 in Q2, and P1 finishes 10–12 in Q3.

### MLQ

Processes stay in one queue. Q1 uses Round Robin with a configurable quantum, Q2 uses FCFS, and Q3 uses SJF.
Higher queues immediately preempt lower queues. An interrupted FCFS or SJF process keeps its turn and resumes
when higher queues are empty. The queue policies follow the [GeeksforGeeks MLQ example](https://www.geeksforgeeks.org/operating-systems/multilevel-queue-mlq-cpu-scheduling/).

Load **MLQ with fixed queue priorities**, or enter arrivals `0 1 2 4 3`, bursts `6 4 3 1 1`, queues
`3 2 1 1 3`, and quantum `2`.

| Interval | Process | Decision |
|----------|---------|----------|
| 0–1 | P1 (Q3) | Only ready job |
| 1–2 | P2 (Q2) | Q2 interrupts Q3 |
| 2–4 | P3 (Q1) | Q1 interrupts Q2 |
| 4–5 | P4 (Q1) | Arrival at quantum expiry goes ahead of requeued P3 |
| 5–6 | P3 (Q1) | Finishes its remaining unit |
| 6–9 | P2 (Q2) | Resumes its interrupted turn |
| 9–14 | P1 (Q3) | Resumes its interrupted turn |
| 14–15 | P5 (Q3) | Finishes the schedule |

Check for average turnaround **7.80**, waiting **4.80**, and response **2.20**. Use Play or Next to see
the interruptions, quantum expiry, and resumptions.

### HRNN

Non-preemptive. Whenever the CPU is free, calculate `(waiting + burst) / burst` for each ready process, where
waiting is the current time minus arrival time. The highest ratio wins. Ties go to the earlier arrival, then the
lower process number. If no process is ready, the CPU is Idle until the next arrival.

Load **HRNN with staggered arrivals** to try arrivals `0 1 5` and bursts `6 4 2`.

| Time | Ready-process ratios | CPU block |
|------|----------------------|-----------|
| 0 | P1 = 1.00 | P1 from 0 to 6 |
| 6 | P2 = (5 + 4) / 4 = 2.25, P3 = (1 + 2) / 2 = 1.50 | P2 from 6 to 10 |
| 10 | P3 = (5 + 2) / 2 = 3.50 | P3 from 10 to 12 |

At time 6, the longer wait gives P2 the higher ratio even though P3 has the shorter burst. Average turnaround is
7.33, average waiting is 3.33, and average response time is 3.33. The response ratio is the dispatch score.
Response time measures the delay from arrival to first start.

### Priority Scheduling

Non-preemptive. Each process also has a priority, a whole number of at least 0, where a **lower number means a higher
priority**. Whenever the CPU is free, the arrived process with the highest priority runs to completion. Ties on
priority go to the earlier arrival, then to the lower process number. When no process has arrived, the CPU is Idle
until the next arrival. Its `results` rows also carry `priority`, so the results table shows a Priority column.

### Preemptive Priority

Preemptive. A lower priority number is higher priority, and a newly ready process preempts the running process only
when its effective priority is strictly higher. Equal priorities do not preempt the running process. When choosing a
process after the CPU becomes free, ties go to earlier arrival, then lower process number.

The **aging interval** defaults to 5 time units and is configurable. Every full interval a process waits in the ready
queue improves its effective priority by 1, clamped at 0. Waiting time is cumulative across preemptions, and running
processes do not age. The results table shows both base and current effective priority, updating the latter with
playback and showing its final value when the schedule is complete. The exam Set B Q7 example uses an interval of
1000 because that problem does not specify aging; this avoids priority changes during the example schedule. A separate
example demonstrates aging-triggered preemption.

## Adding an algorithm

Every algorithm takes processes and returns the same result shape, so the UI can display any of them.

```js
// input
[{ pid: 1, arrival: 0, burst: 5 }, ...]

// output
{
  gantt:    [{ pid: 1, start: 0, end: 2 }, { pid: 'Idle', start: 2, end: 4 }, ...],
  results:  [{ pid, arrival, burst, completion, turnaround, waiting, response }, ...], // sorted by pid
  averages: { turnaround, waiting, response }, // rounded to 2 decimals
  events:   [...] // optional narration events for MLQ, HRNN, and Preemptive Priority
}
```

Build the `gantt` timeline, then call `computeMetrics(processes, gantt)` from `src/algorithms/metrics.js` to get
`results` and `averages`:

```js
import { computeMetrics } from './metrics.js'

export function myAlgorithm(processes) {
  const gantt = [] // ...fill in the timeline
  return { gantt, ...computeMetrics(processes, gantt) }
}
```

Input validation (1–10 processes, Arrival Time ≥ 0, Burst Time ≥ 1, Time Quantum and Aging Interval ≥ 1, whole
numbers, every value at most 1000 so huge inputs cannot freeze the page) is in `src/algorithms/validation.js`.
`validatePriorities` checks the Priorities list (one whole number ≥ 0 per process).

Formulas: Turnaround = Completion − Arrival, Waiting = Turnaround − Burst, Response = First start − Arrival.

## Simulator

`src/App.jsx` is the simulator page for FCFS, Round Robin, SJF, SRTF, LRTF, LJF, MLQ, MLFQ, HRNN, Priority Scheduling, and Preemptive Priority:

- **Arrival times** and **Burst times** are typed as lists, e.g. `0 2 4 6` and `5 3 1 2` (spaces or commas).
  Value *i* of each list becomes process P*i*. Both Priority algorithms add a **Priorities** list; Preemptive Priority
  also adds an **Aging interval**. MLQ adds a **Queues** list and a Q1 time quantum. Press Enter in any field to run.
- **Random** fills in 3–6 random processes and runs them. **Load an example** runs a ready-made set (lecture
  examples, an idle gap, arrivals during a quantum, SJF/SRTF/HRNN with staggered arrivals, MLQ with fixed queue priorities, classic Priority, and
  Preemptive Priority examples).
- Errors appear under the field they belong to.
- After a run, **Play**, **Prev**, **Next** and the slider step through arrivals, scheduling boundaries, and (for
  Preemptive Priority) aging events without splitting continuous Gantt blocks. Decision narration explains
  response ratios, preemption, and tie behavior. The results table fills in as each process finishes, and averages appear at the last step.
- The sun/moon button in the top right switches between light and dark mode. The page follows the system setting
  until you pick one, then remembers your choice.
