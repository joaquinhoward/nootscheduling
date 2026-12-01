const DETAILS = {
  fcfs: {
    title: 'First-Come, First-Served',
    summary:
      'Processes run in the order they arrive. Each one runs to completion before the next one starts.',
    facts: [
      ['Type', 'Non-preemptive'],
      ['Ties', 'Same arrival time: lower process number first'],
      ['Idle', 'The CPU waits when no process has arrived yet'],
    ],
  },
  rr: {
    title: 'Round Robin',
    summary:
      'Each process runs for at most one time quantum, then goes to the back of the ready queue if it still has work left.',
    facts: [
      ['Type', 'Preemptive'],
      [
        'Queue rule',
        'Processes that arrive during a quantum join the queue before the preempted process; a process arriving exactly when the quantum ends joins behind it',
      ],
      ['Ties', 'Same arrival time: lower process number first'],
    ],
  },
  sjf: {
    title: 'Shortest Job First',
    summary:
      'When the CPU is free, the process with the shortest burst time among those that have arrived runs to completion.',
    facts: [
      ['Type', 'Non-preemptive'],
      ['Ties', 'Same burst time: earlier arrival first, then lower process number'],
      ['Idle', 'The CPU waits when no process has arrived yet'],
    ],
  },
  srtf: {
    title: 'Shortest Remaining Time First',
    summary:
      'The ready process with the shortest remaining time runs. A newly arrived process can preempt the current one if its remaining time is shorter.',
    facts: [
      ['Type', 'Preemptive'],
      ['Ties', 'Same remaining time: earlier arrival first, then lower process number'],
      ['Idle', 'The CPU waits when no process has arrived yet'],
    ],
  },
  lrtf: {
    title: 'Longest Remaining Time First',
    summary:
      'The ready process with the longest remaining time runs. As the running process executes, another ready or newly arrived process can overtake it.',
    facts: [
      ['Type', 'Preemptive'],
      ['Ties', 'Same remaining time: earlier arrival first, then lower process number'],
      ['Idle', 'The CPU waits when no process has arrived yet'],
    ],
  },
  ljf: {
    title: 'Longest Job First',
    summary:
      'When the CPU is free, the process with the longest burst time among those that have arrived runs to completion.',
    facts: [
      ['Type', 'Non-preemptive (the preemptive version is LRTF)'],
      ['Ties', 'Same burst time: earlier arrival first, then lower process number'],
      ['Idle', 'The CPU waits when no process has arrived yet'],
    ],
  },
  mlfq: {
    title: 'Multilevel Feedback Queue',
    summary:
      'Every process starts in Queue 1. A process that uses its whole quantum without finishing is demoted to the next queue, and higher queues always run first.',
    facts: [
      ['Queue 1', 'Round Robin, quantum q (highest priority)'],
      ['Queue 2', 'Round Robin, quantum 2q'],
      ['Queue 3', 'First-Come, First-Served (no time limit)'],
      ['Preemption', 'A new arrival in Queue 1 preempts Queue 2 or 3; the preempted process returns to the front of its queue and keeps its remaining quantum'],
    ],
  },
  mlq: {
    title: 'Multilevel Queue Scheduling',
    summary: 'Processes stay in their assigned queue. A higher-priority queue can interrupt a lower-priority queue.',
    facts: [
      ['Queue 1', 'Round Robin (highest priority)'],
      ['Queue 2', 'First-Come, First-Served'],
      ['Queue 3', 'Shortest Job First'],
      ['Resumption', 'Interrupted processes keep their turn and resume when higher queues are empty'],
    ],
  },
  hrnn: {
    title: 'Highest Response Ratio Next',
    summary:
      'When the CPU is free, the ready process with the highest response ratio runs to completion.',
    facts: [
      ['Type', 'Non-preemptive'],
      ['Response ratio', '(Waiting time + burst time) / burst time'],
      ['Ties', 'Same response ratio: earlier arrival first, then lower process number'],
      ['Idle', 'The CPU waits until the next arrival when no process is ready'],
    ],
  },
  priority: {
    title: 'Priority Scheduling',
    summary:
      'When the CPU is free, the process with the highest priority among those that have arrived runs to completion.',
    facts: [
      ['Type', 'Non-preemptive'],
      ['Priority', 'Lower number = higher priority'],
      ['Ties', 'Same priority: earlier arrival first, then lower process number'],
      ['Idle', 'The CPU waits when no process has arrived yet'],
    ],
  },
  'priority-preemptive': {
    title: 'Preemptive Priority Scheduling',
    summary:
      'The ready process with the highest effective priority runs. A higher-priority arrival or a waiting process that ages can preempt it.',
    facts: [
      ['Type', 'Preemptive'],
      ['Priority', 'Lower number = higher priority; effective priority cannot fall below 0'],
      ['Aging', 'Every full interval of ready-queue waiting improves effective priority by 1. Running processes do not age.'],
      ['Ties', 'Equal priority does not preempt the running process; dispatch ties use earlier arrival, then lower process number'],
    ],
  },
}

export default function AlgorithmDetails({ algorithm }) {
  const details = DETAILS[algorithm]
  return (
    <section className="card details" aria-labelledby="details-title">
      <h2 className="card-title" id="details-title">
        Algorithm details
      </h2>
      <p className="details-name">{details.title}</p>
      <p className="muted">{details.summary}</p>
      <dl className="facts">
        {details.facts.map(([term, description]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <div className="formulas">
        <code>TAT = CT − AT</code>
        <code>WT = TAT − BT</code>
        <code>RT = First start − AT</code>
      </div>
    </section>
  )
}
