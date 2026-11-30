import { computeMetrics } from './metrics.js'

// True when process a should run before process b (negative return value).
const before = (a, b, remaining) =>
  remaining.get(b.pid) - remaining.get(a.pid) || a.arrival - b.arrival || a.pid - b.pid

// How many time units `running` can execute before `other` overtakes it.
function unitsUntilOvertaken(running, other, remaining) {
  const diff = remaining.get(running.pid) - remaining.get(other.pid)
  const otherWinsTie =
    other.arrival < running.arrival || (other.arrival === running.arrival && other.pid < running.pid)
  return diff + (otherWinsTie ? 0 : 1)
}

/**
 * Longest Remaining Time First (preemptive).
 *
 * At every unit of time, the ready process with the longest remaining time
 * runs. Ties go to the earlier arrival, then lower process number. When no
 * process has arrived yet, the CPU is Idle until the next arrival.
 *
 * @param {{ pid: number, arrival: number, burst: number }[]} processes
 */
export function lrtf(processes) {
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
    let nextOvertake = Infinity
    for (const other of ready) {
      if (other === process) continue
      nextOvertake = Math.min(nextOvertake, unitsUntilOvertaken(process, other, remaining))
    }

    const run = Math.min(remaining.get(process.pid), nextArrival - time, nextOvertake)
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
