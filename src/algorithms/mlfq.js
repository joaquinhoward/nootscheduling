import { computeMetrics } from './metrics.js'

const LEVELS = 3

/** Time quantum for a queue level (0-based): Q1 = quantum, Q2 = 2 x quantum, Q3 = FCFS (no limit). */
export const levelQuantum = (level, quantum) => (level === LEVELS - 1 ? Infinity : quantum * 2 ** level)

/**
 * Multilevel Feedback Queue with three queues.
 *
 * Q1 is Round Robin with the given quantum, Q2 is Round Robin with twice that
 * quantum, and Q3 is FCFS. Every process starts in Q1. A process that uses its
 * whole quantum without finishing is demoted one queue (Q3 is the bottom). A
 * higher queue always runs first: an arrival into Q1 preempts a running Q2 or
 * Q3 process, which returns to the FRONT of its own queue and keeps the rest of
 * its quantum. Processes arriving together enter Q1 in lower process number
 * order. When nothing is ready, the CPU is Idle until the next arrival.
 *
 * @param {{ pid: number, arrival: number, burst: number }[]} processes
 * @param {number} quantum whole number >= 1 (the Q1 quantum)
 */
export function mlfq(processes, quantum) {
  const arrivals = processes
    .map((p) => ({ ...p, remaining: p.burst, level: 0, slice: null }))
    .sort((a, b) => a.arrival - b.arrival || a.pid - b.pid)
  const queues = Array.from({ length: LEVELS }, () => [])
  const gantt = []
  const events = []
  let time = 0
  let next = 0
  let completed = 0

  while (completed < arrivals.length) {
    while (next < arrivals.length && arrivals[next].arrival <= time) queues[0].push(arrivals[next++])

    const level = queues.findIndex((queue) => queue.length > 0)
    if (level === -1) {
      const end = arrivals[next].arrival
      gantt.push({ pid: 'Idle', start: time, end })
      time = end
      continue
    }

    const p = queues[level].shift()
    if (p.slice === null) p.slice = levelQuantum(level, quantum)
    events.push({ type: 'mlfq-dispatch', time, pid: p.pid, queue: level + 1 })

    // Only a Q1 arrival can interrupt a Q2/Q3 process, so Q1 never stops early.
    const nextArrival = level > 0 && next < arrivals.length ? arrivals[next].arrival : Infinity
    const run = Math.min(p.remaining, p.slice, nextArrival - time)
    gantt.push({ pid: p.pid, start: time, end: time + run })
    time += run
    p.remaining -= run
    p.slice -= run

    if (p.remaining === 0) {
      completed += 1
    } else if (p.slice === 0) {
      p.level = Math.min(level + 1, LEVELS - 1)
      p.slice = null
      queues[p.level].push(p)
      events.push({ type: 'mlfq-demote', time, pid: p.pid, from: level + 1, to: p.level + 1 })
    } else {
      queues[level].unshift(p)
      events.push({ type: 'mlfq-preempt', time, pid: p.pid, queue: level + 1 })
    }
  }

  return { gantt, ...computeMetrics(processes, gantt), events }
}
