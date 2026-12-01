import { MAX_VALUE, splitList } from '../algorithms/validation.js'
import { EXAMPLES } from '../data/examples.js'

const ALGORITHM_OPTIONS = [
  { id: 'fcfs', label: 'FCFS' },
  { id: 'rr', label: 'Round Robin' },
  { id: 'sjf', label: 'SJF' },
  { id: 'srtf', label: 'SRTF' },
  { id: 'lrtf', label: 'LRTF' },
  { id: 'ljf', label: 'LJF' },
  { id: 'mlq', label: 'MLQ' },
  { id: 'mlfq', label: 'MLFQ' },
  { id: 'hrnn', label: 'HRNN' },
  { id: 'priority', label: 'Priority' },
  { id: 'priority-preemptive', label: 'Preemptive Priority' },
]

function FieldErrors({ id, messages }) {
  if (messages.length === 0) return null
  return (
    <ul className="field-errors" id={id}>
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  )
}

function ListField({ id, label, value, onChange, placeholder, errors, hint = 'Separate values with spaces or commas.' }) {
  const count = splitList(value).length
  const invalid = errors.length > 0
  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        <span className="chip">{count === 1 ? '1 value' : `${count} values`}</span>
      </div>
      <input
        id={id}
        className="text-input"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck="false"
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-errors` : `${id}-hint`}
        onChange={(e) => onChange(e.target.value)}
      />
      {invalid ? (
        <FieldErrors id={`${id}-errors`} messages={errors} />
      ) : (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  )
}

export default function ControlsCard({
  algorithm,
  quantum,
  arrival,
  burst,
  queues,
  onQueues,
  priority,
  agingInterval,
  errors,
  onAlgorithm,
  onQuantum,
  onArrival,
  onBurst,
  onPriority,
  onAgingInterval,
  onRun,
  onRandom,
  onExample,
  onReset,
}) {
  const intervalText = String(agingInterval ?? '').trim()
  const parsedInterval = Number(intervalText)
  const hasWholeInterval = intervalText !== '' && Number.isInteger(parsedInterval)
  const adjustAgingInterval = (change) => {
    const current = hasWholeInterval ? parsedInterval : 1
    onAgingInterval(String(Math.max(1, Math.min(MAX_VALUE, current + change))))
  }

  return (
    <form
      className="card controls"
      onSubmit={(event) => {
        event.preventDefault()
        onRun()
      }}
    >
      <h2 className="card-title">Controls</h2>

      <div className="segmented" role="group" aria-label="Algorithm">
        {ALGORITHM_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={option.id === algorithm ? 'active' : ''}
            aria-pressed={option.id === algorithm}
            onClick={() => onAlgorithm(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <ListField
        id="arrival"
        label="Arrival times"
        value={arrival}
        onChange={onArrival}
        placeholder="e.g. 0 2 4 6"
        errors={errors.arrival}
      />
      <ListField
        id="burst"
        label="Burst times"
        value={burst}
        onChange={onBurst}
        placeholder="e.g. 5 3 1 2"
        errors={errors.burst}
      />

      {(algorithm === 'priority' || algorithm === 'priority-preemptive') && (
        <ListField
          id="priority"
          label="Priorities"
          value={priority}
          onChange={onPriority}
          placeholder="e.g. 2 1 3 2"
          errors={errors.priority}
          hint="Lower number = higher priority. Separate values with spaces or commas."
        />
      )}

      {algorithm === 'priority-preemptive' && (
        <div className="field">
          <div className="field-label">
            <label htmlFor="aging-interval">Aging interval</label>
          </div>
          <div className="aging-stepper">
            <input
              id="aging-interval"
              className="text-input aging-stepper-input"
              inputMode="numeric"
              value={agingInterval}
              autoComplete="off"
              aria-invalid={Boolean(errors.agingInterval)}
              aria-describedby={errors.agingInterval ? 'aging-interval-errors' : 'aging-interval-hint'}
              onChange={(e) => onAgingInterval(e.target.value)}
            />
            <div className="aging-stepper-buttons">
              <button
                type="button"
                className="aging-stepper-button"
                aria-label="Increase aging interval"
                title="Increase aging interval"
                disabled={hasWholeInterval && parsedInterval >= MAX_VALUE}
                onClick={() => adjustAgingInterval(1)}
              >
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 8.5 6 3.5l4 5H2Z" />
                </svg>
              </button>
              <button
                type="button"
                className="aging-stepper-button"
                aria-label="Decrease aging interval"
                title="Decrease aging interval"
                disabled={hasWholeInterval && parsedInterval <= 1}
                onClick={() => adjustAgingInterval(-1)}
              >
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="m2 3.5 4 5 4-5H2Z" />
                </svg>
              </button>
            </div>
          </div>
          {errors.agingInterval ? (
            <FieldErrors id="aging-interval-errors" messages={[errors.agingInterval]} />
          ) : (
            <p className="hint" id="aging-interval-hint">
              Every full interval waiting improves effective priority by 1, down to 0. A large interval (up to 1000)
              delays aging and can effectively disable it for shorter schedules.
            </p>
          )}
        </div>
      )}

      {algorithm === 'mlq' && (
        <ListField
          id="queues"
          label="Queues"
          value={queues}
          onChange={onQueues}
          placeholder="e.g. 3 2 1"
          errors={errors.queues}
          hint="Enter one queue per process: 1 = Round Robin, 2 = FCFS, 3 = SJF."
        />
      )}

      {(algorithm === 'rr' || algorithm === 'mlq' || algorithm === 'mlfq') && (
        <div className="field">
          <div className="field-label">
            <label htmlFor="quantum">{algorithm === 'mlq' || algorithm === 'mlfq' ? 'Queue 1 time quantum' : 'Time quantum'}</label>
          </div>
          <input
            id="quantum"
            className="text-input quantum-input"
            inputMode="numeric"
            value={quantum}
            autoComplete="off"
            aria-invalid={Boolean(errors.quantum)}
            aria-describedby={errors.quantum ? 'quantum-errors' : undefined}
            onChange={(e) => onQuantum(e.target.value)}
          />
          {algorithm === 'mlfq' && !errors.quantum && (
            <p className="hint">Queue 2 uses twice this quantum. Queue 3 is FCFS.</p>
          )}
          {errors.quantum && <FieldErrors id="quantum-errors" messages={[errors.quantum]} />}
        </div>
      )}

      {errors.general.length > 0 && (
        <div className="form-error" role="alert">
          {errors.general.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      <button type="submit" className="btn btn-primary btn-block">
        Run simulation
      </button>

      <div className="button-row">
        <button type="button" className="btn btn-secondary" onClick={onRandom}>
          Random
        </button>
        <button type="button" className="btn btn-secondary" onClick={onReset}>
          Reset
        </button>
      </div>

      <label className="examples">
        <span className="sr-only">Load an example</span>
        <select
          className="select"
          value=""
          onChange={(e) => {
            const example = EXAMPLES.find((ex) => ex.id === e.target.value)
            if (example) onExample(example)
          }}
        >
          <option value="" disabled>
            Load an example…
          </option>
          {EXAMPLES.map((example) => (
            <option key={example.id} value={example.id}>
              {example.label}
            </option>
          ))}
        </select>
      </label>

      <p className="hint">Tip: press Enter in any field to run.</p>
    </form>
  )
}
