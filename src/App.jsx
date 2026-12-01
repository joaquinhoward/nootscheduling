import { useEffect, useState } from 'react'
import { fcfs } from './algorithms/fcfs.js'
import { roundRobin } from './algorithms/roundRobin.js'
import { sjf } from './algorithms/sjf.js'
import { srtf } from './algorithms/srtf.js'
import { mlq } from './algorithms/mlq.js'
import { hrnn } from './algorithms/hrnn.js'
import { lrtf } from './algorithms/lrtf.js'
import { ljf } from './algorithms/ljf.js'
import { mlfq } from './algorithms/mlfq.js'
import { priorityScheduling } from './algorithms/priority.js'
import { preemptivePriority } from './algorithms/preemptivePriority.js'
import {
  splitList,
  validateAgingInterval,
  validateLists,
  validatePriorities,
  validateQuantum,
  validateQueues,
} from './algorithms/validation.js'
import { randomPriorities, randomProcesses } from './data/randomProcesses.js'
import { EXAMPLES } from './data/examples.js'
import { describeStep, playbackStepCount, timeAtStep } from './playback.js'
import ControlsCard from './components/ControlsCard.jsx'
import AlgorithmDetails from './components/AlgorithmDetails.jsx'
import StatCards from './components/StatCards.jsx'
import PlaybackBar from './components/PlaybackBar.jsx'
import GanttChart from './components/GanttChart.jsx'
import ResultsTable from './components/ResultsTable.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import './App.css'

// Main simulator page for CPU scheduling algorithms.

const DEFAULT_QUANTUM = '2'
const DEFAULT_AGING_INTERVAL = '5'
const STEP_MS = 700
const NO_ERRORS = { arrival: [], burst: [], priority: [], queues: [], general: [], quantum: null, agingInterval: null }
const ALGORITHM_NAMES = {
  fcfs: 'First-Come, First-Served',
  rr: 'Round Robin',
  sjf: 'Shortest Job First',
  srtf: 'Shortest Remaining Time First',
  hrnn: 'Highest Response Ratio Next',
  lrtf: 'Longest Remaining Time First',
  ljf: 'Longest Job First',
  mlfq: 'Multilevel Feedback Queue',
  mlq: 'Multilevel Queue Scheduling',
  priority: 'Priority Scheduling',
  'priority-preemptive': 'Preemptive Priority Scheduling',
}

// Runs the chosen algorithm on already-validated input.
function runAlgorithm(algorithm, processes, quantum, priorities, agingInterval) {
  if (algorithm === 'mlq') return mlq(processes, quantum)
  if (algorithm === 'rr') return roundRobin(processes, quantum)
  if (algorithm === 'sjf') return sjf(processes)
  if (algorithm === 'srtf') return srtf(processes)
  if (algorithm === 'hrnn') return hrnn(processes)
  if (algorithm === 'lrtf') return lrtf(processes)
  if (algorithm === 'ljf') return ljf(processes)
  if (algorithm === 'mlfq') return mlfq(processes, quantum)
  if (algorithm === 'priority' || algorithm === 'priority-preemptive') {
    const rankedProcesses = processes.map((p, i) => ({ ...p, priority: priorities[i] }))
    if (algorithm === 'priority-preemptive') return preemptivePriority(rankedProcesses, agingInterval)
    return priorityScheduling(rankedProcesses)
  }
  return fcfs(processes)
}

export default function App() {
  const [algorithm, setAlgorithm] = useState('fcfs')
  const [quantum, setQuantum] = useState(DEFAULT_QUANTUM)
  const [arrival, setArrival] = useState('')
  const [burst, setBurst] = useState('')
  const [queues, setQueues] = useState('')
  const [priority, setPriority] = useState('')
  const [agingInterval, setAgingInterval] = useState(DEFAULT_AGING_INTERVAL)
  const [errors, setErrors] = useState(NO_ERRORS)
  const [output, setOutput] = useState(null)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  const total = output ? playbackStepCount(output.gantt, output.results, output.events) : 0
  const isPlaying = playing && step < total

  // Advance one event interval every STEP_MS while playing; stops at the last event.
  useEffect(() => {
    if (!isPlaying) return undefined
    const id = setInterval(() => setStep((s) => Math.min(s + 1, total)), STEP_MS)
    return () => clearInterval(id)
  }, [isPlaying, total])

  // Runs the simulation from explicit values, so Random and Examples can run in
  // the same click that fills the fields.
  const simulate = (values) => {
    const { processes, errors: listErrors } = validateLists(values.arrival, values.burst)
    const isMlq = values.algorithm === 'mlq'
    const assignments = isMlq
      ? validateQueues(values.queues, splitList(values.arrival).length)
      : { queues: null, errors: [] }
    const checked = (values.algorithm === 'rr' || isMlq || values.algorithm === 'mlfq') ? validateQuantum(values.quantum) : { quantum: null, error: null }
    const checkedAging =
      values.algorithm === 'priority-preemptive'
        ? validateAgingInterval(values.agingInterval)
        : { interval: null, error: null }
    const needsPriority = values.algorithm === 'priority' || values.algorithm === 'priority-preemptive'
    const ranked =
      needsPriority
        ? validatePriorities(values.priority, processes ? processes.length : splitList(values.arrival).length)
        : { priorities: null, errors: [] }
    setPlaying(false)

    if (!processes || assignments.errors.length || checked.error || checkedAging.error || ranked.errors.length > 0) {
      setErrors({
        ...listErrors,
        priority: ranked.errors,
        queues: assignments.errors,
        quantum: checked.error,
        agingInterval: checkedAging.error,
      })
      setOutput(null)
      return
    }

    const result = runAlgorithm(
      values.algorithm,
      isMlq ? processes.map((p, i) => ({ ...p, queue: assignments.queues[i] })) : processes,
      checked.quantum,
      ranked.priorities,
      checkedAging.interval,
    )
    setErrors(NO_ERRORS)
    setOutput({ algorithm: values.algorithm, quantum: checked.quantum, ...result })
    setStep(playbackStepCount(result.gantt, result.results, result.events))
  }

  // Any edit hides results and errors that no longer match the inputs.
  const edit = (setter) => (value) => {
    setter(value)
    setOutput(null)
    setErrors(NO_ERRORS)
    setPlaying(false)
  }

  const fill = (values) => {
    setAlgorithm(values.algorithm)
    setQuantum(values.quantum)
    setArrival(values.arrival)
    setBurst(values.burst)
    setQueues(values.queues ?? '')
    setPriority(values.priority ?? '')
    setAgingInterval(values.agingInterval ?? DEFAULT_AGING_INTERVAL)
    simulate({ priority: '', agingInterval: DEFAULT_AGING_INTERVAL, ...values })
  }

  const runRandom = () => {
    const lists = randomProcesses()
    fill({
      algorithm,
      quantum,
      agingInterval,
      ...lists,
      queues: algorithm === 'mlq'
        ? Array.from({ length: splitList(lists.arrival).length }, () => 1 + Math.floor(Math.random() * 3)).join(' ')
        : '',
      priority: randomPriorities(splitList(lists.arrival).length),
    })
  }

  const reset = () => {
    setAlgorithm('fcfs')
    setQuantum(DEFAULT_QUANTUM)
    setArrival('')
    setBurst('')
    setQueues('')
    setPriority('')
    setAgingInterval(DEFAULT_AGING_INTERVAL)
    setErrors(NO_ERRORS)
    setOutput(null)
    setPlaying(false)
  }

  const play = () => {
    if (step >= total) setStep(0)
    setPlaying(true)
  }

  const goTo = (next) => {
    setPlaying(false)
    setStep(Math.max(0, Math.min(next, total)))
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">CS 3104N · Operating Systems</p>
          <h1>CPU Scheduling Simulator</h1>
          <p className="lead">
            Enter your processes, pick an algorithm, and watch the schedule play out step by step.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <div className="layout">
        <aside className="side">
          <ControlsCard
            algorithm={algorithm}
            quantum={quantum}
            arrival={arrival}
            burst={burst}
            queues={queues}
            onQueues={edit(setQueues)}
            priority={priority}
            agingInterval={agingInterval}
            errors={errors}
            onAlgorithm={(id) => {
              // Clicking the algorithm that is already selected keeps the results.
              if (id !== algorithm) edit(setAlgorithm)(id)
            }}
            onQuantum={edit(setQuantum)}
            onArrival={edit(setArrival)}
            onBurst={edit(setBurst)}
            onPriority={edit(setPriority)}
            onAgingInterval={edit(setAgingInterval)}
            onRun={() => simulate({ algorithm, quantum, arrival, burst, priority, queues, agingInterval })}
            onRandom={runRandom}
            onExample={fill}
            onReset={reset}
          />
          <AlgorithmDetails algorithm={algorithm} />
        </aside>

        <main className="main">
          {output ? (
            <>
              <StatCards averages={output.averages} visible={step === total} />

              <section className="card" aria-labelledby="gantt-title">
                <div className="card-head">
                  <h2 className="card-title" id="gantt-title">
                    Gantt chart
                  </h2>
                  <span className="chip">
                    {ALGORITHM_NAMES[output.algorithm]}
                    {output.quantum !== null && ` · q = ${output.quantum}`}
                  </span>
                </div>
                <p className="status" aria-live="polite">
                  {describeStep(output.gantt, output.results, step, output.algorithm, output.events)}
                </p>
                <GanttChart
                  gantt={output.gantt}
                  results={output.results}
                  currentTime={timeAtStep(output.gantt, output.results, step, output.events)}
                />
                <PlaybackBar
                  step={step}
                  total={total}
                  playing={isPlaying}
                  onPlay={play}
                  onPause={() => setPlaying(false)}
                  onPrev={() => goTo(step - 1)}
                  onNext={() => goTo(step + 1)}
                  onSeek={goTo}
                />
              </section>

              <section className="card" aria-labelledby="results-title">
                <h2 className="card-title" id="results-title">
                  Results
                </h2>
                <ResultsTable
                  results={output.results}
                  averages={output.averages}
                  time={timeAtStep(output.gantt, output.results, step, output.events)}
                  complete={step === total}
                  algorithm={output.algorithm}
                  events={output.events}
                />
              </section>
            </>
          ) : (
            <section className="card empty">
              <div className="empty-art" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <h2>No schedule yet</h2>
              <p className="muted">
                Type arrival and burst times in Controls and press Enter, or start from a ready-made set.
              </p>
              <div className="button-row center">
                <button type="button" className="btn btn-primary" onClick={runRandom}>
                  Try random processes
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => fill(EXAMPLES[0])}>
                  Load lecture example
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
