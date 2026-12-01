import { computeMetrics } from './metrics.js'

function comesBefore(candidate, best, time) {
  const candidateNumerator = time - candidate.arrival + candidate.burst
  const bestNumerator = time - best.arrival + best.burst

  // Compare the ratios exactly for the simulator's whole-number inputs.
  return (
    bestNumerator * candidate.burst - candidateNumerator * best.burst ||
    candidate.arrival - best.arrival ||
    candidate.pid - best.pid
  ) < 0
}

/** Schedules each ready process with the highest response ratio to completion. */
export function hrnn(processes) {
  const pending = [...processes]
  const gantt = []
  const events = []
  let time = 0

  while (pending.length > 0) {
    const ready = pending.filter((process) => process.arrival <= time)
    if (ready.length === 0) {
      const nextArrival = Math.min(...pending.map((process) => process.arrival))
      gantt.push({ pid: 'Idle', start: time, end: nextArrival })
      time = nextArrival
      continue
    }

    const selected = ready.reduce((best, candidate) => (
      comesBefore(candidate, best, time) ? candidate : best
    ))
    const { pid, arrival, burst } = selected
    events.push({ type: 'hrnn-dispatch', time, pid, waiting: time - arrival, burst })
    gantt.push({ pid, start: time, end: time + burst })
    time += burst
    pending.splice(pending.indexOf(selected), 1)
  }

  return { gantt, ...computeMetrics(processes, gantt), events }
}
