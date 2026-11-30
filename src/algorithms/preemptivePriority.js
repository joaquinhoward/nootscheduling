import { computeMetrics } from './metrics.js'

const byEffectivePriority = (a, b, effectivePriority) =>
  effectivePriority(a) - effectivePriority(b) || a.arrival - b.arrival || a.pid - b.pid

/**
 * Preemptive Priority Scheduling with ready-queue aging.
 *
 * A lower priority number is higher priority. Every full aging interval spent
 * waiting improves a process's effective priority by one, down to zero. A
 * running process does not age. An equal-priority process does not preempt the
 * current process; ties when dispatching go to earlier arrival, then lower PID.
 *
 * @param {{ pid: number, arrival: number, burst: number, priority: number }[]} processes
 * @param {number} agingInterval positive whole number
 */
export function preemptivePriority(processes, agingInterval) {
  const sorted = [...processes].sort((a, b) => a.arrival - b.arrival || a.pid - b.pid)
  const remaining = new Map(sorted.map((process) => [process.pid, process.burst]))
  const waited = new Map(sorted.map((process) => [process.pid, 0]))
  const ready = []
  const gantt = []
  const events = []
  let time = 0
  let next = 0
  let running = null
  let completed = 0
  let agingAtTime = false

  const effectivePriority = (process) =>
    Math.max(0, process.priority - Math.floor(waited.get(process.pid) / agingInterval))
  const bestReady = () =>
    ready.reduce((best, process) =>
      !best || byEffectivePriority(process, best, effectivePriority) < 0 ? process : best,
    null)

  while (completed < sorted.length) {
    const arrivals = []
    while (next < sorted.length && sorted[next].arrival <= time) {
      arrivals.push(sorted[next])
      ready.push(sorted[next])
      next += 1
    }

    const decisionPoint = arrivals.length > 0 || agingAtTime
    let preempted = false

    if (running) {
      const candidate = bestReady()
      if (candidate && effectivePriority(candidate) < effectivePriority(running)) {
        events.push({
          type: 'preempt',
          time,
          runningPid: running.pid,
          runningPriority: effectivePriority(running),
          selectedPid: candidate.pid,
          selectedPriority: effectivePriority(candidate),
        })
        ready.push(running)
        running = null
        preempted = true
      } else if (decisionPoint) {
        events.push({
          type: candidate && effectivePriority(candidate) === effectivePriority(running) ? 'tie' : 'continue',
          time,
          runningPid: running.pid,
          runningPriority: effectivePriority(running),
          candidatePid: candidate?.pid,
          candidatePriority: candidate ? effectivePriority(candidate) : null,
        })
      }
    }

    if (!running) {
      if (ready.length === 0) {
        const nextArrival = sorted[next].arrival
        gantt.push({ pid: 'Idle', start: time, end: nextArrival })
        time = nextArrival
        continue
      }

      running = bestReady()
      ready.splice(ready.indexOf(running), 1)
      if (!preempted) {
        events.push({
          type: 'dispatch',
          time,
          selectedPid: running.pid,
          selectedPriority: effectivePriority(running),
        })
      }
    }

    const nextArrival = next < sorted.length ? sorted[next].arrival : Infinity
    let nextAging = Infinity
    for (const process of ready) {
      if (effectivePriority(process) === 0) continue
      const waitedTime = waited.get(process.pid)
      const untilAging = agingInterval - (waitedTime % agingInterval)
      nextAging = Math.min(nextAging, untilAging)
    }

    const run = Math.min(remaining.get(running.pid), nextArrival - time, nextAging)
    const end = time + run
    const previousPriorities = new Map(ready.map((process) => [process.pid, effectivePriority(process)]))
    const lastBlock = gantt[gantt.length - 1]

    if (lastBlock?.pid === running.pid && lastBlock.end === time) {
      lastBlock.end = end
    } else {
      gantt.push({ pid: running.pid, start: time, end })
    }

    for (const process of ready) {
      waited.set(process.pid, waited.get(process.pid) + run)
    }
    remaining.set(running.pid, remaining.get(running.pid) - run)
    time = end

    agingAtTime = false
    for (const process of ready) {
      const previousPriority = previousPriorities.get(process.pid)
      const currentPriority = effectivePriority(process)
      if (currentPriority < previousPriority) {
        agingAtTime = true
        events.push({
          type: 'aging',
          time,
          pid: process.pid,
          from: previousPriority,
          to: currentPriority,
          waited: waited.get(process.pid),
        })
      }
    }

    if (remaining.get(running.pid) === 0) {
      running = null
      completed += 1
    }
  }

  const { results, averages } = computeMetrics(processes, gantt)
  const priorityOf = new Map(processes.map((process) => [process.pid, process.priority]))
  return {
    gantt,
    results: results.map((result) => ({ ...result, priority: priorityOf.get(result.pid) })),
    averages,
    events,
  }
}
