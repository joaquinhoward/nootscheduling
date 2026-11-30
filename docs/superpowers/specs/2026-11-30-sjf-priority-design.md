# SJF and Priority Scheduling — Design

## Intent

Add **Shortest Job First** and **Priority Scheduling** to the CPU Scheduling Simulator (CS 3104N final project),
following the same format as FCFS and Round Robin: pure functions in `src/algorithms/`, the shared
`computeMetrics` helper, hand-checked tests, and a place on the test page.

## Non-goals

- SRTF and Preemptive Priority. They are separate algorithms in the project list.
- Changing FCFS, Round Robin or the shared output shape.

## Rules

Both are **non-preemptive**: once a process starts, it runs to completion. When no process has arrived, the Gantt
chart gets an **Idle** block until the next arrival.

- **SJF:** the arrived process with the shortest burst runs next. Ties: earlier arrival, then lower process number.
- **Priority:** the arrived process with the **lowest priority number** (highest priority) runs next. Ties: earlier
  arrival, then lower process number. Priority is a whole number from 0 to 1000.

## Interface

```js
sjf(processes)                 // processes: [{ pid, arrival, burst }]
priorityScheduling(processes)  // processes: [{ pid, arrival, burst, priority }]
// → { gantt, results, averages }, same shape as fcfs; priority results rows also carry `priority`
validatePriorities(text, count) // → { priorities: number[] | null, errors: string[] }
```

## Test cases (hand-computed)

- SJF: P1(0,7) P2(2,4) P3(4,1) P4(5,4) → P1 0–7, P3 7–8, P2 8–12, P4 12–16; avg TAT 8.00, avg WT 4.00.
- SJF all at 0: bursts 6 8 7 3 → P4, P1, P3, P2; avg WT 7.00.
- SJF does not preempt; burst ties go to earlier arrival, then lower process number; Idle gaps.
- Priority all at 0: bursts 10 1 2 1 5, priorities 3 1 4 5 2 → P2 0–1, P5 1–6, P1 6–16, P3 16–18, P4 18–19;
  avg TAT 12.00, avg WT 8.20.
- Priority does not preempt; ties go to earlier arrival, then lower process number; Idle gaps.
- Priorities list: missing, wrong count, negative, non-numeric, over 1000.
