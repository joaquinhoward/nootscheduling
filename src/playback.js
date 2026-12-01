/**
 * Helpers for stepping through a Gantt timeline at process arrivals and
 * scheduling boundaries without splitting the displayed Gantt blocks.
 */

/** Times at which playback advances: arrivals, scheduler events, and Gantt boundaries. */
export function playbackTimes(gantt, results, events = []) {
  const end = gantt.length > 0 ? gantt[gantt.length - 1].end : 0
  const times = new Set([0, end])

  for (const block of gantt) {
    times.add(block.start)
    times.add(block.end)
  }
  for (const result of results) {
    if (Number.isFinite(result.arrival) && result.arrival >= 0 && result.arrival <= end) {
      times.add(result.arrival)
    }
  }
  for (const event of events) {
    if (Number.isFinite(event.time) && event.time >= 0 && event.time <= end) times.add(event.time)
  }

  return [...times].sort((a, b) => a - b)
}

export function playbackStepCount(gantt, results, events = []) {
  return Math.max(0, playbackTimes(gantt, results, events).length - 1)
}

/** The time reached after `step` playback intervals. */
export function timeAtStep(gantt, results, step, events = []) {
  const times = playbackTimes(gantt, results, events)
  const index = Math.max(0, Math.min(step, times.length - 1))
  return times[index] ?? 0
}

export function effectivePrioritiesAtTime(results, events = [], time = 0) {
  const priorities = new Map(results.map((result) => [result.pid, result.priority]))
  for (const event of events) {
    if (event.type === 'aging' && event.time <= time && priorities.has(event.pid)) {
      priorities.set(event.pid, event.to)
    }
  }
  return priorities
}

function describeArrivals(results, time, algorithm) {
  return results
    .filter((result) => result.arrival === time)
    .sort((a, b) => a.pid - b.pid)
    .map(({ pid, burst, priority }) => {
      if (burst === undefined) return `At ${time}, P${pid} arrives.`
      if (algorithm === 'priority-preemptive') {
        return `At ${time}, P${pid} arrives with burst time ${burst} and priority ${priority}.`
      }
      return `At ${time}, P${pid} arrives with burst time ${burst}.`
    })
}

function describePriorityEvents(events, time) {
  return events
    .filter((event) => event.time === time)
    .map((event) => {
      if (event.type === 'aging') {
        return `P${event.pid}'s effective priority improves from ${event.from} to ${event.to} after ${event.waited} units waiting in the ready queue.`
      }
      if (event.type === 'preempt') {
        return `P${event.selectedPid} (effective priority ${event.selectedPriority}) outranks P${event.runningPid} (${event.runningPriority}), so it preempts P${event.runningPid}.`
      }
      if (event.type === 'tie') {
        return `P${event.candidatePid} ties P${event.runningPid} at effective priority ${event.runningPriority}, so the running process keeps the CPU.`
      }
      if (event.type === 'continue') {
        return `P${event.runningPid} keeps running because no ready process has a strictly higher effective priority.`
      }
      if (event.type === 'dispatch') {
        return `P${event.selectedPid} is selected next with effective priority ${event.selectedPriority} (lower numbers are higher priority).`
      }
      return ''
    })
    .filter(Boolean)
}

function describeMlqEvents(events, time) {
  return events.filter((event) => event.time === time).flatMap(({ type, pid, queue, higherQueue }) => {
    if (type === 'mlq-preempt') return [`Q${higherQueue} preempts P${pid} (Q${queue}).`]
    if (type === 'mlq-quantum') return [`P${pid}'s quantum expires and it returns to the back of Q${queue}.`]
    if (type === 'mlq-resume') return [`P${pid} resumes in Q${queue}.`]
    if (type === 'mlq-dispatch') return [`Q${queue} selects P${pid}.`]
    return []
  })
}

function describeMlfqEvents(events, time) {
  return events.filter((event) => event.time === time).flatMap(({ type, pid, queue, from, to }) => {
    if (type === 'mlfq-dispatch') return [`Q${queue} selects P${pid}.`]
    if (type === 'mlfq-demote') return [`P${pid} used its whole quantum and is demoted from Q${from} to Q${to}.`]
    if (type === 'mlfq-preempt') return [`A new arrival in Q1 preempts P${pid}, which returns to the front of Q${queue}.`]
    return []
  })
}

function describeHrnnDispatch(events, time) {
  const dispatch = events.find((event) => event.type === 'hrnn-dispatch' && event.time === time)
  if (!dispatch) return []

  const { pid, waiting, burst } = dispatch
  const ratio = ((waiting + burst) / burst).toFixed(2)
  return [`P${pid} is selected with response ratio (${waiting} + ${burst}) / ${burst} = ${ratio}.`]
}

function remainingAtTime(gantt, results, pid, time) {
  const process = results.find((result) => result.pid === pid)
  if (!process) return 0

  const used = gantt.reduce((total, block) => {
    if (block.pid !== pid) return total
    return total + Math.max(0, Math.min(block.end, time) - block.start)
  }, 0)

  return Math.max(0, process.burst - used)
}

function describeRemainingDecision(gantt, results, time, runningPid, algorithm) {
  const isLongest = algorithm === 'lrtf'
  const ready = results
    .filter((process) => process.arrival <= time)
    .map((process) => ({
      ...process,
      remaining: remainingAtTime(gantt, results, process.pid, time),
    }))
    .filter((process) => process.remaining > 0)
    .sort(
      (a, b) =>
        (isLongest ? b.remaining - a.remaining : a.remaining - b.remaining) ||
        a.arrival - b.arrival ||
        a.pid - b.pid,
    )
  const selected = ready[0]
  if (!selected) return []

  const adjective = isLongest ? 'longest' : 'shortest'
  const selectedName = `P${selected.pid}`
  const selectedTime = `${selected.remaining} ${selected.remaining === 1 ? 'unit' : 'units'}`
  const runningName = `P${runningPid}`
  const runningTime = remainingAtTime(gantt, results, runningPid, time)

  if (selected.pid === runningPid) {
    return [`${runningName} remains ${adjective} with ${selectedTime} remaining and continues.`]
  }
  if (runningTime === 0) {
    return [`${selectedName} has the ${adjective} remaining time (${selectedTime}) and is selected next.`]
  }

  return [
    `${selectedName} has the ${adjective} remaining time (${selectedTime}), so it preempts ${runningName} (${runningTime} remaining).`,
  ]
}

function describeRoundRobinDecision(block, end, arrivals, finishes) {
  if (finishes) return []

  const name = `P${block.pid}`
  if (block.end === end) {
    return arrivals.length > 0
      ? [`New arrivals join the ready queue before ${name} is requeued at the back as its quantum expires.`]
      : [`${name}'s quantum expires and it returns to the back of the ready queue.`]
  }

  if (arrivals.length > 0) {
    return [`New arrivals join the ready queue; ${name} continues until its quantum expires.`]
  }

  return []
}

/** The status line shown under the Gantt chart for a playback interval. */
export function describeStep(gantt, results, step, algorithm, events = []) {
  if (step === 0) return 'Press Play or Next to step through the schedule.'

  const times = playbackTimes(gantt, results, events)
  const start = times[step - 1]
  const end = times[step]
  const block = gantt.find((item) => item.start <= start && item.end >= end)
  const prefix = `Step ${step} of ${times.length - 1}: `
  const parts = []

  if (step === 1) {
    parts.push(...describeArrivals(results, start, algorithm))
    if (algorithm === 'mlq') parts.push(...describeMlqEvents(events, start))
    if (algorithm === 'mlfq') parts.push(...describeMlfqEvents(events, start))
    if (algorithm === 'hrnn') parts.push(...describeHrnnDispatch(events, start))
    if (algorithm === 'priority-preemptive') parts.push(...describePriorityEvents(events, start))
  }

  if (block.pid === 'Idle') {
    parts.push(`CPU is idle from ${start} to ${end}.`)
  } else {
    const name = `P${block.pid}`
    parts.push(`${name} runs from ${start} to ${end}.`)

    const finishes = results.find((result) => result.pid === block.pid)?.completion === end
    if (finishes) parts.push(`${name} finishes.`)

    const arrivals = results.filter((result) => result.arrival === end)
    parts.push(...describeArrivals(results, end, algorithm))

    if (algorithm === 'srtf' && arrivals.length > 0) {
      parts.push(...describeRemainingDecision(gantt, results, end, block.pid, algorithm))
    } else if (algorithm === 'lrtf' && (arrivals.length > 0 || block.end === end)) {
      parts.push(...describeRemainingDecision(gantt, results, end, block.pid, algorithm))
    } else if (algorithm === 'rr') {
      parts.push(...describeRoundRobinDecision(block, end, arrivals, finishes))
    }
    if (algorithm === 'priority-preemptive') parts.push(...describePriorityEvents(events, end))
  }

  if (block.pid === 'Idle') {
    parts.push(...describeArrivals(results, end, algorithm))
    if (algorithm === 'priority-preemptive') parts.push(...describePriorityEvents(events, end))
  }

  if (algorithm === 'mlq') parts.push(...describeMlqEvents(events, end))
  if (algorithm === 'mlfq') parts.push(...describeMlfqEvents(events, end))
  if (algorithm === 'hrnn') parts.push(...describeHrnnDispatch(events, end))

  return `${prefix}${parts.join(' ')}`
}
