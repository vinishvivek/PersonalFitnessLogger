// src/pages/BodyStats.jsx
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey } from '../db/db'
import { WaterGrid } from '../components/WaterGrid'
import { TrendLine } from '../components/TrendChart'

export default function BodyStats() {
  const [showMeasSheet,   setShowMeasSheet]   = useState(false)
  const [showWeightSheet, setShowWeightSheet] = useState(false)
  const [newWeight,       setNewWeight]       = useState('')

  // All hooks at top
  const profile      = useLiveQuery(() => db.profile.toArray().then(r => r[0]))
  const weights      = useLiveQuery(() => db.weightEntries.orderBy('date').reverse().limit(30).toArray())
  const measurements = useLiveQuery(() => db.measurements.orderBy('weekStart').reverse().limit(10).toArray())
  const todayWater   = useLiveQuery(() => db.waterEntries.where('date').equals(todayKey()).first())

  if (!profile) return <div className="p-6 text-t3">Loading…</div>

  const waterGoal    = profile.waterGoalMl  || 2500
  const glassMl      = profile.waterGlassMl || 200
  const totalGlasses = Math.floor(waterGoal / glassMl)
  const consumed     = todayWater?.glasses  || 0
  const waterMl      = consumed * glassMl

  const setWater = async (glasses) => {
    const ml = glasses * glassMl
    if (todayWater) {
      await db.waterEntries.update(todayWater.id, { ml, glasses })
    } else {
      await db.waterEntries.add({ date: todayKey(), ml, glasses })
    }
  }

  const saveWeight = async () => {
    const kg = parseFloat(newWeight)
    if (!kg) return
    await db.weightEntries.add({ date: todayKey(), kg })
    setNewWeight('')
    setShowWeightSheet(false)
  }

  const latest = measurements?.[0]
  const prev   = measurements?.[1]
  const sites  = ['chestCm','waistCm','hipsCm','bicepLeftCm','bicepRightCm',
                   'thighLeftCm','thighRightCm','calfLeftCm','calfRightCm','neckCm']
  const labels = ['Chest','Waist','Hips','Bicep L','Bicep R','Thigh L','Thigh R','Calf L','Calf R','Neck']

  const weightChartData = (weights || []).map(w => ({ label: w.date.slice(5), value: w.kg })).reverse()
  const waistChartData  = (measurements || [])
    .filter(m => m.waistCm)
    .map(m => ({ label: m.weekStart.slice(5), value: m.waistCm }))
    .reverse()

  return (
    <div className="px-4 pb-8">
      <h1 className="text-[20px] font-bold text-t1 pt-4 pb-2">Body stats</h1>

      {/* Water */}
      <span className="sec-label">Water intake today</span>
      <div className="card">
        <div className="flex justify-between items-center">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-[26px] font-bold text-t1">{waterMl}</span>
              <span className="text-[13px] text-t3">/ {waterGoal} ml</span>
            </div>
            <p className="text-[11px] text-t3 mt-0.5">{consumed} of {totalGlasses} glasses</p>
          </div>
          <span className="text-[20px] font-bold text-accent">
            {Math.round(waterMl / waterGoal * 100)}%
          </span>
        </div>
        <div className="h-1.5 bg-bg3 rounded-full overflow-hidden mt-3">
          <div className="h-full bg-accent rounded-full transition-all"
            style={{width:`${Math.min(waterMl / waterGoal * 100, 100)}%`}}/>
        </div>
        <WaterGrid consumed={consumed} total={totalGlasses} onToggle={setWater}/>
      </div>

      {/* Weight */}
      <div className="flex items-center justify-between">
        <span className="sec-label">Morning weight</span>
        <button onClick={() => setShowWeightSheet(true)}
          className="text-[12px] text-accent font-medium mt-4 mb-2">
          {weights?.[0] ? 'Update' : 'Log weight'}
        </button>
      </div>
      <div className="card">
        {weights?.[0] ? (
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-[26px] font-bold text-t1">{weights[0].kg.toFixed(1)}</span>
              <span className="text-[13px] text-t3">kg</span>
            </div>
            {weights[1] && (
              <p className="text-[11px] mt-1"
                style={{color: weights[0].kg <= weights[1].kg ? '#22C98A' : '#F5923B'}}>
                {weights[0].kg <= weights[1].kg ? '▼' : '▲'} {Math.abs(weights[0].kg - weights[1].kg).toFixed(1)} kg vs yesterday
              </p>
            )}
          </div>
        ) : (
          <p className="text-t3 text-[13px]">Not logged today.</p>
        )}
      </div>

      {/* Weekly measurements */}
      <div className="flex items-center justify-between">
        <span className="sec-label">
          Weekly measurements{latest ? ` — W${getISOWeek(latest.weekStart)}` : ''}
        </span>
        <button onClick={() => setShowMeasSheet(true)}
          className="text-[12px] text-accent font-medium mt-4 mb-2">
          Log week
        </button>
      </div>
      {latest ? (
        <div className="card">
          {sites.map((s, i) => {
            const val  = latest[s]
            const pval = prev?.[s]
            if (!val) return null
            const delta = pval ? val - pval : null
            return (
              <div key={s} className="flex justify-between items-center py-2 border-b border-white/[0.04] last:border-0">
                <span className="text-[13px] text-t2">{labels[i]}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-t1">{val.toFixed(1)} cm</span>
                  {delta != null && (
                    <span className="text-[11px] font-semibold w-10 text-right"
                      style={{color: delta === 0 ? '#555' : delta < 0 ? '#22C98A' : '#F5923B'}}>
                      {delta === 0 ? '—' : (delta > 0 ? '+' : '') + delta.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card"><p className="text-t3 text-[13px]">No measurements logged yet.</p></div>
      )}

      {/* Charts */}
      {waistChartData.length > 1 && (
        <>
          <span className="sec-label">Waist trend</span>
          <div className="card p-3"><TrendLine data={waistChartData} color="#F5923B" height={90}/></div>
        </>
      )}
      {weightChartData.length > 1 && (
        <>
          <span className="sec-label">Weight trend</span>
          <div className="card p-3"><TrendLine data={weightChartData} color="#3B8FF5" height={90}/></div>
        </>
      )}

      {/* Sheets */}
      {showMeasSheet   && <MeasurementSheet onClose={() => setShowMeasSheet(false)}/>}
      {showWeightSheet && (
        <div className="fixed inset-0 bg-black/60 z-20 flex items-end max-w-md mx-auto"
          onClick={() => setShowWeightSheet(false)}>
          <div className="w-full bg-bg1 rounded-t-2xl p-5 border-t border-white/[0.07]"
            onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[16px] font-semibold text-t1">Log weight</h3>
              <button onClick={() => setShowWeightSheet(false)} className="text-t3 text-xl">✕</button>
            </div>
            <div className="flex items-baseline justify-center gap-2 py-4">
              <input type="number" step="0.1" placeholder="82.4" value={newWeight}
                onChange={e => setNewWeight(e.target.value)}
                className="bg-transparent text-[48px] font-bold text-t1 w-36 text-center focus:outline-none"
                autoFocus/>
              <span className="text-[20px] text-t3 font-bold">kg</span>
            </div>
            <button className="btn-primary" disabled={!newWeight} onClick={saveWeight}>Save</button>
          </div>
        </div>
      )}
    </div>
  )
}

function MeasurementSheet({ onClose }) {
  const fields = [
    ['chestCm','Chest'],['waistCm','Waist'],['hipsCm','Hips'],['neckCm','Neck'],
    ['bicepLeftCm','Bicep L'],['bicepRightCm','Bicep R'],
    ['thighLeftCm','Thigh L'],['thighRightCm','Thigh R'],
    ['calfLeftCm','Calf L'],['calfRightCm','Calf R'],
  ]
  const [vals, setVals] = useState({})

  const save = async () => {
    const entry = { weekStart: getWeekStart(todayKey()) }
    fields.forEach(([k]) => { if (vals[k]) entry[k] = parseFloat(vals[k]) })
    await db.measurements.add(entry)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-20 flex items-end max-w-md mx-auto"
      onClick={onClose}>
      <div className="w-full bg-bg1 rounded-t-2xl p-5 border-t border-white/[0.07] max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-[16px] font-semibold text-t1">Weekly measurements</h3>
          <button onClick={onClose} className="text-t3 text-xl">✕</button>
        </div>
        <div className="space-y-2">
          {fields.map(([k, label]) => (
            <div key={k} className="flex items-center gap-3">
              <span className="text-t2 text-[13px] w-20 flex-shrink-0">{label}</span>
              <input type="number" step="0.1" className="input-field flex-1" placeholder="cm"
                value={vals[k] || ''} onChange={e => setVals(v => ({...v, [k]: e.target.value}))}/>
            </div>
          ))}
        </div>
        <button className="btn-primary mt-4" onClick={save}>Save measurements</button>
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

function getISOWeek(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  d.setHours(0,0,0,0)
  d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7)
  const week1 = new Date(d.getFullYear(), 0, 4)
  return 1 + Math.round(((d - week1) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7)
}