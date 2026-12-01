import { computeMetrics } from './metrics.js'

// True when process a should run before process b: longer burst first.
const before = (a, b) => (b.burst - a.burst || a.arrival - b.arrival || a.pid - b.pid) < 0

/**
 * Longest Job First (non-preemptive).
 *
 * Whenever the CPU is free, the arrived process with the longest burst time
 * runs to completion. Ties on burst time go to the earlier arrival, then to
 * the lower process number. When no process has arrived yet, the CPU is Idle
 * until the next arrival. (The preemptive version is LRTF.)
 *
 * @param {{ pid: number, arrival: number, burst: number }[]} processes
 */
export function ljf(processes) {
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

  return { gantt, ...computeMetrics(processes, gantt) }
}
