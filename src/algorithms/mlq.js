import { computeMetrics } from './metrics.js'

const byArrival = (a, b) => a.arrival - b.arrival || a.pid - b.pid
const byBurst = (a, b) => a.burst - b.burst || byArrival(a, b)

/** Fixed-priority MLQ with Q1 Round Robin, Q2 FCFS and Q3 SJF. */
export function mlq(processes, quantum) {
  const arrivals = processes.map((p) => ({ ...p, remaining: p.burst })).sort(byArrival)
  const ready = [[], [], []]
  const paused = [null, null, null]
  const gantt = []
  const events = []
  let next = 0
  let time = 0
  let running = null
  let sliceLeft = 0

  while (next < arrivals.length || running || ready.some((queue) => queue.length) || paused.some(Boolean)) {
    while (arrivals[next]?.arrival === time) {
      const process = arrivals[next++]
      ready[process.queue - 1].push(process)
    }

    if (running?.remaining === 0) {
      running = null
    } else if (running?.queue === 1 && sliceLeft === 0) {
      events.push({ type: 'mlq-quantum', time, pid: running.pid, queue: 1 })
      ready[0].push(running)
      running = null
    }

    const highest = ready.findIndex((queue, index) => paused[index] || queue.length > 0)
    if (running && highest >= 0 && highest < running.queue - 1) {
      events.push({ type: 'mlq-preempt', time, pid: running.pid, queue: running.queue, higherQueue: highest + 1 })
      paused[running.queue - 1] = running
      running = null
    }

    const dispatched = !running
    if (dispatched) {
      if (highest === -1) {
        if (next === arrivals.length) break
        const end = arrivals[next].arrival
        gantt.push({ pid: 'Idle', start: time, end })
        time = end
        continue
      }

      const resuming = paused[highest]
      if (!resuming && highest === 2) ready[highest].sort(byBurst)
      running = resuming || ready[highest].shift()
      paused[highest] = null
      sliceLeft = running.queue === 1 ? quantum : Infinity
      events.push({ type: resuming ? 'mlq-resume' : 'mlq-dispatch', time, pid: running.pid, queue: running.queue })
    }

    const nextArrival = arrivals[next]?.arrival ?? Infinity
    const duration = Math.min(running.remaining, sliceLeft, nextArrival - time)
    const end = time + duration
    if (dispatched) gantt.push({ pid: running.pid, start: time, end })
    else gantt[gantt.length - 1].end = end
    running.remaining -= duration
    sliceLeft -= duration
    time = end
  }

  const { results, averages } = computeMetrics(processes, gantt)
  const queues = new Map(processes.map(({ pid, queue }) => [pid, queue]))
  return { gantt, results: results.map((result) => ({ ...result, queue: queues.get(result.pid) })), averages, events }
}
