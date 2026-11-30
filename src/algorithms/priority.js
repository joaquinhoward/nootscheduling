import { computeMetrics } from './metrics.js'

// True when process a should run before process b.
const before = (a, b) => (a.priority - b.priority || a.arrival - b.arrival || a.pid - b.pid) < 0

/**
 * Priority Scheduling (non-preemptive).
 *
 * A lower priority number means a higher priority. Whenever the CPU is free,
 * the arrived process with the lowest priority number runs to completion.
 * Ties on priority go to the earlier arrival, then to the lower process
 * number. When no process has arrived yet, the CPU is Idle until the next
 * arrival.
 *
 * Each row in `results` also carries the process's `priority`, so the results
 * table can show it.
 *
 * @param {{ pid: number, arrival: number, burst: number, priority: number }[]} processes
 */
export function priorityScheduling(processes) {
  const waiting = [...processes]
  const gantt = []
  let time = 0

  while (waiting.length > 0) {
    const ready = waiting.filter((p) => p.arrival <= time)

    if (ready.length === 0) {
      const nextArrival = Math.min(...waiting.map((p) => p.arrival))
      gantt.push({ pid: 'Idle', start: time, end: nextArrival })
      time = nextArrival
      continue
    }

    const p = ready.reduce((best, q) => (before(q, best) ? q : best))
    gantt.push({ pid: p.pid, start: time, end: time + p.burst })
    time += p.burst
    waiting.splice(waiting.indexOf(p), 1)
  }

  const { results, averages } = computeMetrics(processes, gantt)
  const priorityOf = new Map(processes.map((p) => [p.pid, p.priority]))
  return {
    gantt,
    results: results.map((r) => ({ ...r, priority: priorityOf.get(r.pid) })),
    averages,
  }
}
