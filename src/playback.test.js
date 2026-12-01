import { describe, it, expect } from 'vitest'
import { hrnn } from './algorithms/hrnn.js'
import {
  describeStep,
  effectivePrioritiesAtTime,
  playbackStepCount,
  playbackTimes,
  timeAtStep,
} from './playback.js'

const gantt = [
  { pid: 1, start: 0, end: 2 },
  { pid: 'Idle', start: 2, end: 4 },
  { pid: 2, start: 4, end: 6 },
  { pid: 1, start: 6, end: 7 },
]
const results = [
  { pid: 1, completion: 7 },
  { pid: 2, completion: 6 },
]

describe('timeAtStep', () => {
  it('includes arrival events without splitting Gantt blocks', () => {
    const processes = [
      { pid: 1, arrival: 0 },
      { pid: 2, arrival: 1 },
    ]
    const blocks = [
      { pid: 1, start: 0, end: 3 },
      { pid: 2, start: 3, end: 5 },
    ]

    expect(playbackTimes(blocks, processes)).toEqual([0, 1, 3, 5])
    expect(playbackStepCount(blocks, processes)).toBe(3)
    expect(timeAtStep(blocks, processes, 0)).toBe(0)
    expect(timeAtStep(blocks, processes, 1)).toBe(1)
    expect(timeAtStep(blocks, processes, 2)).toBe(3)
    expect(timeAtStep(blocks, processes, 3)).toBe(5)
  })

  it('keeps the existing block boundaries as playback events', () => {
    expect(timeAtStep(gantt, results, 0)).toBe(0)
    expect(timeAtStep(gantt, results, 2)).toBe(4)
    expect(timeAtStep(gantt, results, 4)).toBe(7)
  })

  it('includes scheduler event times without splitting Gantt blocks', () => {
    const blocks = [{ pid: 1, start: 0, end: 5 }]
    const processes = [{ pid: 1, arrival: 0 }]
    const events = [{ time: 2, type: 'aging' }]

    expect(playbackTimes(blocks, processes, events)).toEqual([0, 2, 5])
    expect(playbackStepCount(blocks, processes, events)).toBe(2)
    expect(timeAtStep(blocks, processes, 1, events)).toBe(2)
  })
})

describe('effectivePrioritiesAtTime', () => {
  it('updates current priorities as aging events are reached and keeps the final values', () => {
    const processes = [
      { pid: 1, priority: 3 },
      { pid: 2, priority: 4 },
    ]
    const events = [
      { type: 'aging', time: 3, pid: 2, from: 4, to: 3 },
      { type: 'aging', time: 4, pid: 1, from: 3, to: 2 },
      { type: 'aging', time: 5, pid: 2, from: 3, to: 2 },
      { type: 'preempt', time: 6, runningPid: 1, selectedPid: 2 },
    ]

    expect([...effectivePrioritiesAtTime(processes, events, 2)]).toEqual([
      [1, 3],
      [2, 4],
    ])
    expect([...effectivePrioritiesAtTime(processes, events, 4)]).toEqual([
      [1, 2],
      [2, 3],
    ])
    expect([...effectivePrioritiesAtTime(processes, events, 6)]).toEqual([
      [1, 2],
      [2, 2],
    ])
  })
})

describe('describeStep', () => {
  it('describes each kind of step', () => {
    expect(describeStep(gantt, results, 0)).toBe('Press Play or Next to step through the schedule.')
    expect(describeStep(gantt, results, 1)).toBe('Step 1 of 4: P1 runs from 0 to 2.')
    expect(describeStep(gantt, results, 2)).toBe('Step 2 of 4: CPU is idle from 2 to 4.')
    expect(describeStep(gantt, results, 3)).toBe('Step 3 of 4: P2 runs from 4 to 6. P2 finishes.')
    expect(describeStep(gantt, results, 4)).toBe('Step 4 of 4: P1 runs from 6 to 7. P1 finishes.')
  })

  it('gives arrivals their own playback boundary and keeps the running block intact', () => {
    expect(
      describeStep(
        [
          { pid: 'Idle', start: 0, end: 17 },
          { pid: 3, start: 17, end: 26 },
          { pid: 2, start: 26, end: 30 },
        ],
        [
          { pid: 3, arrival: 17, burst: 9, completion: 26 },
          { pid: 2, arrival: 20, burst: 10, completion: 30 },
        ],
        2,
        'srtf',
      ),
    ).toBe(
      'Step 2 of 4: P3 runs from 17 to 20. At 20, P2 arrives with burst time 10. P3 remains shortest with 6 units remaining and continues.',
    )
  })

  it('explains why SRTF preempts the running process', () => {
    expect(
      describeStep(
        [
          { pid: 1, start: 0, end: 2 },
          { pid: 2, start: 2, end: 4 },
          { pid: 1, start: 4, end: 10 },
        ],
        [
          { pid: 1, arrival: 0, burst: 8, completion: 10 },
          { pid: 2, arrival: 2, burst: 2, completion: 4 },
        ],
        1,
        'srtf',
      ),
    ).toBe(
      'Step 1 of 3: At 0, P1 arrives with burst time 8. P1 runs from 0 to 2. At 2, P2 arrives with burst time 2. P2 has the shortest remaining time (2 units), so it preempts P1 (6 remaining).',
    )
  })

  it('explains Round Robin arrivals and quantum expiration', () => {
    const blocks = [
      { pid: 1, start: 0, end: 2 },
      { pid: 2, start: 2, end: 4 },
      { pid: 1, start: 4, end: 5 },
      { pid: 2, start: 5, end: 6 },
    ]
    const processes = [
      { pid: 1, arrival: 0, burst: 3, completion: 5 },
      { pid: 2, arrival: 1, burst: 3, completion: 6 },
    ]

    expect(describeStep(blocks, processes, 1, 'rr')).toBe(
      'Step 1 of 5: At 0, P1 arrives with burst time 3. P1 runs from 0 to 1. At 1, P2 arrives with burst time 3. New arrivals join the ready queue; P1 continues until its quantum expires.',
    )
    expect(describeStep(blocks, processes, 2, 'rr')).toBe(
      "Step 2 of 5: P1 runs from 1 to 2. P1's quantum expires and it returns to the back of the ready queue.",
    )
  })

  it('describes arrivals at time zero before the first process runs', () => {
    expect(
      describeStep(
        [{ pid: 1, start: 0, end: 2 }],
        [{ pid: 1, arrival: 0, burst: 2, completion: 2 }],
        1,
      ),
    ).toBe('Step 1 of 1: At 0, P1 arrives with burst time 2. P1 runs from 0 to 2. P1 finishes.')
  })

  it('describes a process finishing before another process arrives at the same time', () => {
    expect(
      describeStep(
        [
          { pid: 'Idle', start: 0, end: 17 },
          { pid: 3, start: 17, end: 26 },
          { pid: 2, start: 26, end: 28 },
        ],
        [
          { pid: 3, arrival: 17, burst: 9, completion: 26 },
          { pid: 2, arrival: 26, burst: 2, completion: 28 },
        ],
        2,
        'srtf',
      ),
    ).toBe(
      'Step 2 of 3: P3 runs from 17 to 26. P3 finishes. At 26, P2 arrives with burst time 2. P2 has the shortest remaining time (2 units) and is selected next.',
    )
  })

  it('explains why LRTF continues or preempts when remaining time drops', () => {
    const blocks = [
      { pid: 1, start: 0, end: 2 },
      { pid: 2, start: 2, end: 3 },
      { pid: 1, start: 3, end: 4 },
    ]
    const processes = [
      { pid: 1, arrival: 0, burst: 3, completion: 4 },
      { pid: 2, arrival: 1, burst: 2, completion: 3 },
    ]

    expect(describeStep(blocks, processes, 1, 'lrtf')).toBe(
      'Step 1 of 4: At 0, P1 arrives with burst time 3. P1 runs from 0 to 1. At 1, P2 arrives with burst time 2. P1 remains longest with 2 units remaining and continues.',
    )
    expect(describeStep(blocks, processes, 2, 'lrtf')).toBe(
      'Step 2 of 4: P1 runs from 1 to 2. P2 has the longest remaining time (2 units), so it preempts P1 (1 remaining).',
    )
  })

  it('explains aging and preemption decisions for Preemptive Priority', () => {
    const events = [
      { type: 'dispatch', time: 0, selectedPid: 1, selectedPriority: 2 },
      { type: 'aging', time: 2, pid: 2, from: 3, to: 2, waited: 2 },
      {
        type: 'tie',
        time: 2,
        runningPid: 1,
        runningPriority: 2,
        candidatePid: 2,
        candidatePriority: 2,
      },
      { type: 'aging', time: 4, pid: 2, from: 2, to: 1, waited: 4 },
      {
        type: 'preempt',
        time: 4,
        runningPid: 1,
        runningPriority: 2,
        selectedPid: 2,
        selectedPriority: 1,
      },
    ]

    expect(
      describeStep(
        [
          { pid: 1, start: 0, end: 4 },
          { pid: 2, start: 4, end: 6 },
          { pid: 1, start: 6, end: 8 },
        ],
        [
          { pid: 1, arrival: 0, burst: 6, priority: 2, completion: 8 },
          { pid: 2, arrival: 0, burst: 2, priority: 3, completion: 6 },
        ],
        2,
        'priority-preemptive',
        events,
      ),
    ).toBe(
      `Step 2 of 4: P1 runs from 2 to 4. P2's effective priority improves from 2 to 1 after 4 units waiting in the ready queue. P2 (effective priority 1) outranks P1 (2), so it preempts P1.`,
    )
  })
})

it('narrates HRNN dispatches without adding playback steps or preempting on arrival', () => {
  const { gantt, results, events } = hrnn([
    { pid: 1, arrival: 0, burst: 4 },
    { pid: 2, arrival: 2, burst: 1 },
    { pid: 3, arrival: 8, burst: 2 },
  ])
  expect(playbackTimes(gantt, results, events)).toEqual([0, 2, 4, 5, 8, 10])
  expect(playbackTimes(gantt, results, events)).toEqual(playbackTimes(gantt, results))
  const first = describeStep(gantt, results, 1, 'hrnn', events)
  expect(first).toContain('P1 is selected with response ratio (0 + 4) / 4 = 1.00.')
  expect(first).toContain('P1 runs from 0 to 2. At 2, P2 arrives')
  expect(first).not.toContain('P2 is selected')
  expect(describeStep(gantt, results, 2, 'hrnn', events)).toContain(
    'P1 finishes. P2 is selected with response ratio (2 + 1) / 1 = 3.00.',
  )
  expect(describeStep(gantt, results, 4, 'hrnn', events)).toContain(
    'At 8, P3 arrives with burst time 2. P3 is selected with response ratio (0 + 2) / 2 = 1.00.',
  )
})
