import { describe, it, expect } from 'vitest'
import { describeStep, playbackStepCount, playbackTimes, timeAtStep } from './playback.js'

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
})
