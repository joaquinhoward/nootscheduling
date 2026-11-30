/**
 * Helpers for stepping through a Gantt timeline one block at a time.
 * Step 0 is "nothing has run yet"; step k means the first k blocks are shown.
 */

/** The time reached after `step` blocks. */
export function timeAtStep(gantt, step) {
  return step === 0 ? 0 : gantt[step - 1].end
}

function arrivalsInBlock(results, block, isFirstBlock) {
  const grouped = new Map()

  for (const result of results) {
    if (!Number.isFinite(result.arrival)) continue
    const atStart = isFirstBlock && result.arrival === block.start
    if (!atStart && (result.arrival <= block.start || result.arrival > block.end)) continue

    const arrivals = grouped.get(result.arrival) ?? []
    arrivals.push(result)
    grouped.set(result.arrival, arrivals)
  }

  return [...grouped.entries()]
    .sort(([a], [b]) => a - b)
    .map(([time, processes]) => ({ time, processes }))
}

function describeArrivals({ time, processes }) {
  return processes.map(({ pid, burst }) =>
    burst === undefined
      ? `At ${time}, P${pid} arrives.`
      : `At ${time}, P${pid} arrives with burst time ${burst}.`,
  )
}

/** The status line shown under the Gantt chart for a step. */
export function describeStep(gantt, results, step) {
  if (step === 0) return 'Press Play or Next to step through the schedule.'

  const block = gantt[step - 1]
  const prefix = `Step ${step} of ${gantt.length}: `
  const arrivals = arrivalsInBlock(results, block, step === 1)
  if (block.pid === 'Idle') {
    const arrivalDescriptions = arrivals.flatMap(describeArrivals)
    return `${prefix}CPU is idle from ${block.start} to ${block.end}.${arrivalDescriptions.length ? ` ${arrivalDescriptions.join(' ')}` : ''}`
  }

  const name = `P${block.pid}`
  const finishes = results.find((r) => r.pid === block.pid)?.completion === block.end
  const parts = []
  let cursor = block.start
  let hasRun = false

  for (const arrival of arrivals.filter(({ time }) => time < block.end)) {
    if (arrival.time > cursor) {
      parts.push(`${name} ${hasRun ? 'continues' : 'runs'} from ${cursor} to ${arrival.time}.`)
      cursor = arrival.time
      hasRun = true
    }
    parts.push(...describeArrivals(arrival))
  }

  if (cursor < block.end) {
    parts.push(`${name} ${hasRun ? 'continues' : 'runs'} from ${cursor} to ${block.end}.`)
  }
  if (finishes) parts.push(`${name} finishes.`)
  for (const arrival of arrivals.filter(({ time }) => time === block.end)) {
    parts.push(...describeArrivals(arrival))
  }

  return `${prefix}${parts.join(' ')}`
}
