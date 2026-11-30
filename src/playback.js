/**
 * Helpers for stepping through a Gantt timeline at process arrivals and
 * scheduling boundaries without splitting the displayed Gantt blocks.
 */

/** Times at which playback advances: arrivals and Gantt block boundaries. */
export function playbackTimes(gantt, results) {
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

  return [...times].sort((a, b) => a - b)
}

export function playbackStepCount(gantt, results) {
  return Math.max(0, playbackTimes(gantt, results).length - 1)
}

/** The time reached after `step` playback intervals. */
export function timeAtStep(gantt, results, step) {
  const times = playbackTimes(gantt, results)
  const index = Math.max(0, Math.min(step, times.length - 1))
  return times[index] ?? 0
}

function describeArrivals(results, time) {
  return results
    .filter((result) => result.arrival === time)
    .sort((a, b) => a.pid - b.pid)
    .map(({ pid, burst }) =>
      burst === undefined
        ? `At ${time}, P${pid} arrives.`
        : `At ${time}, P${pid} arrives with burst time ${burst}.`,
    )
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

function describeSrtfDecision(gantt, results, time, runningPid) {
  const ready = results
    .filter((process) => process.arrival <= time)
    .map((process) => ({
      ...process,
      remaining: remainingAtTime(gantt, results, process.pid, time),
    }))
    .filter((process) => process.remaining > 0)
    .sort(
      (a, b) =>
        a.remaining - b.remaining || a.arrival - b.arrival || a.pid - b.pid,
    )
  const selected = ready[0]
  if (!selected) return []

  const selectedName = `P${selected.pid}`
  const selectedTime = `${selected.remaining} ${selected.remaining === 1 ? 'unit' : 'units'}`
  const runningName = `P${runningPid}`
  const runningTime = remainingAtTime(gantt, results, runningPid, time)

  if (selected.pid === runningPid) {
    return [`${runningName} remains shortest with ${selectedTime} remaining and continues.`]
  }
  if (runningTime === 0) {
    return [`${selectedName} has the shortest remaining time (${selectedTime}) and is selected next.`]
  }

  return [
    `${selectedName} has the shortest remaining time (${selectedTime}), so it preempts ${runningName} (${runningTime} remaining).`,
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
export function describeStep(gantt, results, step, algorithm) {
  if (step === 0) return 'Press Play or Next to step through the schedule.'

  const times = playbackTimes(gantt, results)
  const start = times[step - 1]
  const end = times[step]
  const block = gantt.find((item) => item.start <= start && item.end >= end)
  const prefix = `Step ${step} of ${times.length - 1}: `
  const parts = []

  if (step === 1) parts.push(...describeArrivals(results, start))

  if (block.pid === 'Idle') {
    parts.push(`CPU is idle from ${start} to ${end}.`)
  } else {
    const name = `P${block.pid}`
    parts.push(`${name} runs from ${start} to ${end}.`)

    const finishes = results.find((result) => result.pid === block.pid)?.completion === end
    if (finishes) parts.push(`${name} finishes.`)

    const arrivals = results.filter((result) => result.arrival === end)
    parts.push(...describeArrivals(results, end))

    if (algorithm === 'srtf' && arrivals.length > 0) {
      parts.push(...describeSrtfDecision(gantt, results, end, block.pid))
    } else if (algorithm === 'rr') {
      parts.push(...describeRoundRobinDecision(block, end, arrivals, finishes))
    }
  }

  if (block.pid === 'Idle') parts.push(...describeArrivals(results, end))

  return `${prefix}${parts.join(' ')}`
}
