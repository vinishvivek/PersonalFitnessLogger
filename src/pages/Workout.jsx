// src/pages/Workout.jsx
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey, MUSCLE_GROUPS, GROUP_COLORS } from '../db/db'
import { MuscleGroupPill, TrendBadge } from '../components/MuscleGroupPill'
import { TrendLine } from '../components/TrendChart'

export default function Workout() {
  const [view, setView] = useState('session') // 'session' | 'progress'
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h1 className="text-[20px] font-bold text-t1">{view === 'session' ? 'Workout' : 'Progress'}</h1>
        <button onClick={() => setView(v => v === 'session' ? 'progress' : 'session')}
          className="w-9 h-9 rounded-full bg-bg2 border border-white/[0.07] flex items-center justify-center text-lg">
          {view === 'session' ? '📊' : '📋'}
        </button>
      </div>
      {view === 'session' ? <SessionView/> : <ProgressView/>}
    </div>
  )
}

function SessionView() {
  const [showAddEx, setShowAddEx]   = useState(null) // muscle group string
  const [showAddSet, setShowAddSet] = useState(null) // exercise object

  const date    = todayKey()
  const session = useLiveQuery(async () => {
    const sessions = await db.sessions.where('date').equals(date).toArray()
    return sessions[0] || null
  }, [date])

  const exercises = useLiveQuery(async () => {
    if (!session) return []
    return db.exercises.where('sessionId').equals(session.id).sortBy('sortOrder')
  }, [session])

  const allSets = useLiveQuery(async () => {
    if (!exercises?.length) return []
    const ids = exercises.map(e => e.id)
    return db.sets.where('exerciseId').anyOf(ids).toArray()
  }, [exercises])

  const grouped = MUSCLE_GROUPS
    .map(g => ({ group: g, exes: (exercises || []).filter(e => e.muscleGroup === g) }))
    .filter(g => g.exes.length > 0)

  const totalVol = (exes) => (allSets || [])
    .filter(s => exes.some(e => e.id === s.exerciseId))
    .reduce((a, s) => a + s.weightKg * s.reps, 0)

  const maxVol = Math.max(...grouped.map(g => totalVol(g.exes)), 1)

  const ensureSession = async (name = '') => {
    if (session) return session
    const id = await db.sessions.add({ date, name })
    return { id, date, name }
  }

  const addExercise = async (group, name) => {
    const s = await ensureSession()
    const count = (exercises || []).length
    await db.exercises.add({ sessionId: s.id, name, muscleGroup: group, sortOrder: count })
    setShowAddEx(null)
  }

  const addSet = async (ex, weightKg, reps) => {
    const existing = (allSets || []).filter(s => s.exerciseId === ex.id)
    await db.sets.add({ exerciseId: ex.id, setNumber: existing.length + 1, weightKg, reps })
    setShowAddSet(null)
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-24">
      {/* Session name */}
      {session && (
        <input className="input-field mb-3" placeholder="Session name (e.g. Push day)"
          defaultValue={session.name}
          onBlur={async e => { await db.sessions.update(session.id, { name: e.target.value }) }}/>
      )}

      {/* Volume summary */}
      {grouped.length > 0 && (
        <div className="card mb-1">
          <p className="text-[11px] text-t3 font-semibold uppercase tracking-[0.5px] mb-2">Session volume</p>
          {grouped.map(g => {
            const vol = totalVol(g.exes)
            return (
              <div key={g.group} className="flex items-center gap-2 py-1.5 border-b border-white/[0.04] last:border-0">
                <span className="text-[12px] text-t2 w-20">{g.group.charAt(0).toUpperCase()+g.group.slice(1)}</span>
                <div className="flex-1 h-1 bg-bg3 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{width:`${(vol/maxVol)*100}%`, background: GROUP_COLORS[g.group]}}/>
                </div>
                <span className="text-[11px] text-t3 w-16 text-right">{Math.round(vol)} kg</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Exercises by group */}
      {grouped.map(g => (
        <div key={g.group}>
          <div className="my-3"><MuscleGroupPill group={g.group}/></div>
          {g.exes.map(ex => {
            const sets = (allSets || []).filter(s => s.exerciseId === ex.id).sort((a,b) => a.setNumber - b.setNumber)
            const vol  = sets.reduce((a,s) => a + s.weightKg * s.reps, 0)
            return (
              <div key={ex.id} className="card mb-2">
                <div className="flex justify-between items-center mb-2.5">
                  <span className="text-[15px] font-semibold text-t1">{ex.name}</span>
                  <span className="text-[11px] text-t3">{Math.round(vol)} kg</span>
                </div>
                {sets.map(s => (
                  <div key={s.id} className="flex items-center gap-2.5 py-1.5 border-b border-white/[0.04] last:border-0">
                    <span className="w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0"
                      style={{background:`${GROUP_COLORS[g.group]}20`, color: GROUP_COLORS[g.group]}}>
                      {s.setNumber}
                    </span>
                    <span className="flex-1 text-[13px] font-medium text-t1">{s.weightKg} kg × {s.reps} reps</span>
                    <span className="text-[11px] text-t3">{Math.round(s.weightKg * s.reps)} kg</span>
                  </div>
                ))}
                <button className="add-row-btn" onClick={() => setShowAddSet(ex)}>+ Add set</button>
              </div>
            )
          })}
          <button className="add-row-btn" onClick={() => setShowAddEx(g.group)}>
            + Add {g.group} exercise
          </button>
        </div>
      ))}

      <button className="add-row-btn mt-3 text-accent border-accent/30"
        onClick={() => setShowAddEx(MUSCLE_GROUPS[0])}>
        + Add muscle group
      </button>

      {/* Add exercise sheet */}
      {showAddEx && <AddExSheet group={showAddEx} groups={MUSCLE_GROUPS}
        onAdd={addExercise} onClose={() => setShowAddEx(null)}/>}

      {/* Add set sheet */}
      {showAddSet && <AddSetSheet exercise={showAddSet}
        onAdd={(w,r) => addSet(showAddSet, w, r)} onClose={() => setShowAddSet(null)}/>}
    </div>
  )
}

function AddExSheet({ group, groups, onAdd, onClose }) {
  const [name, setName]     = useState('')
  const [grp, setGrp]       = useState(group)
  return (
    <Sheet title="New exercise" onClose={onClose}>
      <div className="space-y-3">
        <input className="input-field" placeholder="Exercise name" value={name}
          onChange={e => setName(e.target.value)} autoFocus/>
        <div className="flex flex-wrap gap-2">
          {groups.map(g => (
            <button key={g} onClick={() => setGrp(g)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all`}
              style={grp === g
                ? { background: GROUP_COLORS[g], color:'#fff' }
                : { background:`${GROUP_COLORS[g]}20`, color: GROUP_COLORS[g] }}>
              {g.charAt(0).toUpperCase()+g.slice(1)}
            </button>
          ))}
        </div>
        <button className="btn-primary" disabled={!name.trim()} onClick={() => onAdd(grp, name.trim())}>
          Add exercise
        </button>
      </div>
    </Sheet>
  )
}

function AddSetSheet({ exercise, onAdd, onClose }) {
  const [weight, setWeight] = useState('')
  const [reps,   setReps]   = useState('')
  const w = parseFloat(weight), r = parseInt(reps)
  const vol   = (w && r) ? Math.round(w * r) : null
  const oneRM = (w && r && r > 1) ? (w * (1 + r / 30)).toFixed(1) : null
  return (
    <Sheet title={`Add set — ${exercise.name}`} onClose={onClose}>
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-[11px] text-t3 block mb-1">Weight (kg)</label>
            <input className="input-field" type="number" placeholder="80" value={weight}
              onChange={e => setWeight(e.target.value)} autoFocus/>
          </div>
          <div className="flex-1">
            <label className="text-[11px] text-t3 block mb-1">Reps</label>
            <input className="input-field" type="number" placeholder="8" value={reps}
              onChange={e => setReps(e.target.value)}/>
          </div>
        </div>
        {vol && (
          <div className="card-inner flex justify-between text-[13px]">
            <span className="text-t2">Volume</span>
            <span className="font-bold text-accent">{vol} kg</span>
          </div>
        )}
        {oneRM && (
          <div className="card-inner flex justify-between text-[13px]">
            <span className="text-t2">Est. 1RM</span>
            <span className="font-bold text-green">{oneRM} kg</span>
          </div>
        )}
        <button className="btn-primary" disabled={!w || !r} onClick={() => onAdd(w, r)}>
          Save set
        </button>
      </div>
    </Sheet>
  )
}

function ProgressView() {
  const [group, setGroup] = useState('chest')

  const sessions  = useLiveQuery(() => db.sessions.orderBy('date').toArray(), [])
  const exercises = useLiveQuery(() => db.exercises.toArray(), [])
  const allSets   = useLiveQuery(() => db.sets.toArray(), [])

  if (!sessions || !exercises || !allSets) return <div className="p-6 text-t3">Loading…</div>

  // Weekly volume for selected group
  const weeklyData = (() => {
    const byWeek = {}
    sessions.forEach(s => {
      const exes = exercises.filter(e => e.sessionId === s.id && e.muscleGroup === group)
      const vol  = allSets.filter(st => exes.some(e => e.id === st.exerciseId))
                          .reduce((a, st) => a + st.weightKg * st.reps, 0)
      if (vol === 0) return
      const week = getWeekStart(s.date)
      byWeek[week] = (byWeek[week] || 0) + vol
    })
    return Object.entries(byWeek).sort().map(([w, v]) => ({ label: w.slice(5), value: Math.round(v) }))
  })()

  // Exercise history for group
  const exNames = [...new Set(exercises.filter(e => e.muscleGroup === group).map(e => e.name))]
  const exStats = exNames.map(name => {
    const relevant = exercises.filter(e => e.name === name && e.muscleGroup === group)
      .sort((a, b) => {
        const sa = sessions.find(s => s.id === a.sessionId)?.date || ''
        const sb = sessions.find(s => s.id === b.sessionId)?.date || ''
        return sa.localeCompare(sb)
      })
    const last = relevant[relevant.length - 1]
    const prev = relevant[relevant.length - 2]
    const lastVol = last ? allSets.filter(s => s.exerciseId === last.id).reduce((a,s) => a + s.weightKg*s.reps, 0) : 0
    const prevVol = prev ? allSets.filter(s => s.exerciseId === prev.id).reduce((a,s) => a + s.weightKg*s.reps, 0) : 0
    const topSet  = last ? allSets.filter(s => s.exerciseId === last.id).sort((a,b) => b.weightKg - a.weightKg)[0] : null
    const trendPct = prevVol > 0 ? ((lastVol - prevVol) / prevVol) * 100 : 0
    return { name, lastVol, prevVol, trendPct, topSet }
  })

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Group selector */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
        {MUSCLE_GROUPS.map(g => (
          <button key={g} onClick={() => setGroup(g)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all`}
            style={group === g
              ? { background: GROUP_COLORS[g], color:'#fff' }
              : { background:`${GROUP_COLORS[g]}18`, color: GROUP_COLORS[g], border:`1px solid ${GROUP_COLORS[g]}40` }}>
            {g.charAt(0).toUpperCase()+g.slice(1)}
          </button>
        ))}
      </div>

      <div className="px-4 pb-24">
        {weeklyData.length > 0 && (
          <>
            <span className="sec-label">Weekly volume — {group}</span>
            <div className="card p-3">
              <TrendLine data={weeklyData} color={GROUP_COLORS[group]} height={100}/>
            </div>
          </>
        )}

        <span className="sec-label">Exercises</span>
        <div className="card">
          {exStats.length === 0 && <p className="text-t3 text-[13px]">No exercises logged for {group} yet.</p>}
          {exStats.map((ex, i) => (
            <div key={ex.name} className={`flex items-center justify-between py-2.5 ${i < exStats.length-1 ? 'border-b border-white/[0.04]' : ''}`}>
              <div>
                <p className="text-[13px] font-medium text-t1">{ex.name}</p>
                <p className="text-[11px] text-t3 mt-0.5">
                  {ex.topSet ? `Last: ${ex.topSet.weightKg} kg × ${ex.topSet.reps} · ${Math.round(ex.lastVol)} kg total` : 'No sets yet'}
                </p>
              </div>
              {ex.prevVol > 0 && <TrendBadge pct={ex.trendPct}/>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function getWeekStart(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  return d.toISOString().slice(0, 10)
}

// Shared bottom sheet wrapper
function Sheet({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/60 z-20 flex items-end max-w-md mx-auto" onClick={onClose}>
      <div className="w-full bg-bg1 rounded-t-2xl p-5 border-t border-white/[0.07]"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-semibold text-t1">{title}</h3>
          <button onClick={onClose} className="text-t3 text-xl">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
