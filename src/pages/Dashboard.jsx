// src/pages/Dashboard.jsx
import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey, sumMacros } from '../db/db'
import { CalorieRing, MetricCard } from '../components/Layout'
import { TrendLine } from '../components/TrendChart'

export default function Dashboard() {
  const profile        = useLiveQuery(() => db.profile.toArray().then(r => r[0]))
  const foods          = useLiveQuery(() => db.foods.toArray())
  const todayEntries   = useLiveQuery(() => db.foodEntries.where('date').equals(todayKey()).toArray())
  const weights        = useLiveQuery(() => db.weightEntries.orderBy('date').reverse().limit(14).toArray())
  const todayWater     = useLiveQuery(() => db.waterEntries.where('date').equals(todayKey()).first())
  const todaySession   = useLiveQuery(() => db.sessions.where('date').equals(todayKey()).first())
  const latestMeasurement = useLiveQuery(() => db.measurements.orderBy('weekStart').reverse().first())

  // All hooks are called above — safe to return early after this point
  if (!profile || !foods) return <div className="p-6 text-t3">Loading…</div>

  const macros      = sumMacros(todayEntries || [], foods)
  const calorieGoal = profile.calorieGoal || 2200
  const waterGoal   = profile.waterGoalMl || 2500
  const waterMl     = todayWater?.ml || 0

  const hour     = new Date().getHours()
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'

  const weightData = (weights || [])
    .map(w => ({ label: w.date.slice(5), value: w.kg }))
    .reverse()

  return (
    <div className="px-4 pb-8">
      {/* Header */}
      <div className="flex justify-between items-start pt-4 pb-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-t1">
            Good {greeting}, {profile.name} 👋
          </h1>
          <p className="text-[12px] text-t3 mt-0.5">
            {new Date().toLocaleDateString('en-GB', {
              weekday:'long', day:'numeric', month:'long', year:'numeric'
            })}
          </p>
        </div>
      </div>

      {/* Calorie card */}
      <div className="card">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-[11px] text-t3 uppercase tracking-[0.5px] font-semibold">Calories today</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-[30px] font-bold tracking-tight text-t1">
                {Math.round(macros.calories)}
              </span>
              <span className="text-[13px] text-t3">/ {calorieGoal} kcal</span>
            </div>
            <p className="text-[11px] text-t3 mt-0.5">
              {Math.max(0, calorieGoal - Math.round(macros.calories))} kcal remaining
            </p>
          </div>
          <CalorieRing consumed={macros.calories} goal={calorieGoal}/>
        </div>
        <div className="flex gap-2 mt-3">
          {[
            { label:'Protein', val: macros.protein,  color:'#3B8FF5' },
            { label:'Carbs',   val: macros.carbs,    color:'#F5923B' },
            { label:'Fat',     val: macros.fat,       color:'#22C98A' },
          ].map(m => (
            <div key={m.label} className="flex-1 card-inner text-center py-2">
              <p className="text-[10px] text-t3 font-medium">{m.label}</p>
              <p className="text-[15px] font-bold mt-0.5" style={{color:m.color}}>
                {Math.round(m.val)}g
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 2×2 metrics */}
      <div className="grid grid-cols-2 gap-2.5 mb-2.5">
        <MetricCard
          label="⚖️ Weight"
          value={weights?.[0] ? weights[0].kg.toFixed(1) : '—'}
          unit="kg"
          sub={
            weights?.[0] && weights?.[1]
              ? `${weights[0].kg <= weights[1].kg ? '▼' : '▲'} ${Math.abs(weights[0].kg - weights[1].kg).toFixed(1)} kg yesterday`
              : 'Not logged'
          }
          subColor={weights?.[0] && weights?.[1] && weights[0].kg <= weights[1].kg ? '#22C98A' : '#F5923B'}
        />
        <MetricCard
          label="💧 Water"
          value={(waterMl / 1000).toFixed(1)}
          unit="L"
          sub={`Goal ${(waterGoal / 1000).toFixed(1)} L`}
          progress={waterMl / waterGoal}
          color="#3B8FF5"
        />
        <MetricCard
          label="📏 Waist"
          value={latestMeasurement?.waistCm ?? '—'}
          unit="cm"
          sub="Latest measurement"
        />
        <MetricCard
          label="🏋️ Workout"
          value={todaySession?.name || '—'}
          unit=""
          sub={todaySession ? 'Session logged' : 'Not logged'}
        />
      </div>

      {/* Weight chart */}
      {weightData.length > 1 && (
        <>
          <span className="sec-label">Weight — {weightData.length} days</span>
          <div className="card p-3">
            <TrendLine data={weightData} color="#3B8FF5" height={90}/>
          </div>
        </>
      )}
    </div>
  )
}