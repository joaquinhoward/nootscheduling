import { computeMetrics } from './metrics.js'

// True when process a should run before process b.
const before = (a, b, remaining) =>
  remaining.get(a.pid) - remaining.get(b.pid) || a.arrival - b.arrival || a.pid - b.pid

/**
 * Shortest Remaining Time First (preemptive).
 *
 * At each arrival or completion, the ready process with the shortest
 * remaining time runs. Ties go to the earlier arrival, then lower process
 * number. When no process has arrived yet, the CPU is Idle until the next
 * arrival.
 *
 * @param {{ pid: number, arrival: number, burst: number }[]} processes
 */
export function srtf(processes) {
  const sorted = [...processes].sort((a, b) => a.arrival - b.arrival || a.pid - b.pid)
  const remaining = new Map(sorted.map((p) => [p.pid, p.burst]))
  const ready = []
  const gantt = []
  let time = 0
  let next = 0
  let completed = 0

  while (completed < sorted.length) {
    while (next < sorted.length && sorted[next].arrival <= time) {
      ready.push(sorted[next])
      next += 1
    }

    if (ready.length === 0) {
      const nextArrival = sorted[next].arrival
      gantt.push({ pid: 'Idle', start: time, end: nextArrival })
      time = nextArrival
      continue
    }

    const process = ready.reduce((best, candidate) =>
      before(candidate, best, remaining) < 0 ? candidate : best,
    )
    const nextArrival = next < sorted.length ? sorted[next].arrival : Infinity
    const run = Math.min(remaining.get(process.pid), nextArrival - time)
    const end = time + run
    const lastBlock = gantt[gantt.length - 1]

    if (lastBlock?.pid === process.pid && lastBlock.end === time) {
      lastBlock.end = end
    } else {
      gantt.push({ pid: process.pid, start: time, end })
    }

    remaining.set(process.pid, remaining.get(process.pid) - run)
    time = end

    if (remaining.get(process.pid) === 0) {
      ready.splice(ready.indexOf(process), 1)
      completed += 1
    }
  }

  return { gantt, ...computeMetrics(processes, gantt) }
}
