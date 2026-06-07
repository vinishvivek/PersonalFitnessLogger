// src/pages/FoodLog.jsx
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey, sumMacros, macros, MEAL_SLOTS } from '../db/db'
import { MacroDoughnut, CalorieBar } from '../components/TrendChart'
import CameraSheet from './CameraSheet'

export default function FoodLog() {
  const [date, setDate]       = useState(todayKey())
  const [showCam, setShowCam] = useState(false)
  const [addSlot, setAddSlot] = useState(null)

  // All hooks at the top — no early returns before these
  const foods   = useLiveQuery(() => db.foods.toArray())
  const entries = useLiveQuery(() => db.foodEntries.where('date').equals(date).toArray(), [date])
  const profile = useLiveQuery(() => db.profile.toArray().then(r => r[0]))
  const calHistory = useLiveQuery(async () => {
    const rows = await db.foodEntries.orderBy('date').reverse().limit(200).toArray()
    const allFoods = await db.foods.toArray()
    const byDate = {}
    rows.forEach(e => { byDate[e.date] = (byDate[e.date] || []).concat(e) })
    return Object.entries(byDate).slice(0, 14).map(([d, es]) => ({
      label: d.slice(5),
      value: Math.round(sumMacros(es, allFoods).calories),
    })).reverse()
  }, [])

  if (!foods || !entries) return <div className="p-6 text-t3">Loading…</div>

  const total = sumMacros(entries, foods)
  const goal  = profile?.calorieGoal || 2200

  const shiftDate = (d) => {
    const dt = new Date(date)
    dt.setDate(dt.getDate() + d)
    setDate(dt.toISOString().slice(0, 10))
  }

  return (
    <div className="px-4 pb-8 relative">
      {/* Date nav */}
      <div className="flex items-center justify-between py-3">
        <button onClick={() => shiftDate(-1)} className="text-t3 text-lg px-2">‹</button>
        <span className="text-[12px] text-t2 font-medium">
          {new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
            weekday:'short', day:'numeric', month:'short'
          })}
        </span>
        <button onClick={() => shiftDate(1)} className="text-t3 text-lg px-2">›</button>
      </div>

      {/* Calorie summary */}
      <div className="flex justify-between items-center mb-3">
        <span className="text-[12px] text-t3">{Math.round(total.calories)} kcal consumed</span>
        <span className="text-[12px] font-semibold text-accent">{Math.round(total.calories)} / {goal}</span>
      </div>

      {/* Meal slots */}
      {MEAL_SLOTS.map(slot => (
        <MealSection key={slot} slot={slot}
          entries={entries.filter(e => e.slot === slot)}
          foods={foods} date={date}
          onAdd={() => setAddSlot(slot)}/>
      ))}

      {/* Macros + calorie chart */}
      {total.calories > 0 && (
        <>
          <span className="sec-label">Macros</span>
          <div className="card p-3">
            <MacroDoughnut protein={total.protein} carbs={total.carbs} fat={total.fat}/>
          </div>
          {calHistory?.length > 0 && (
            <>
              <span className="sec-label">Calories — 14 days</span>
              <div className="card p-3">
                <CalorieBar data={calHistory} goal={goal} height={90}/>
              </div>
            </>
          )}
        </>
      )}

      {/* FAB */}
      <button onClick={() => setShowCam(true)}
        className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-accent flex items-center justify-center text-2xl shadow-lg shadow-accent/40 z-10">
        📷
      </button>

      {addSlot && (
        <AddFoodSheet slot={addSlot} date={date} foods={foods} onClose={() => setAddSlot(null)}/>
      )}
      {showCam && <CameraSheet date={date} onClose={() => setShowCam(false)}/>}
    </div>
  )
}

function MealSection({ slot, entries, foods, date, onAdd }) {
  const isOop = slot === 'Out of scope'
  const total = sumMacros(entries, foods)
  return (
    <div className="mb-1">
      <span className="sec-label">{slot}</span>
      <div className="card">
        {entries.map(e => {
          const food = foods.find(f => f.id === e.foodId)
          if (!food) return null
          const m = macros(food, e.grams)
          return (
            <div key={e.id} className="flex items-center justify-between py-2.5 border-b border-white/[0.04] last:border-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-t1">{food.name}</span>
                  {isOop && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange/15 text-orange">
                      out of scope
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-t3">
                  {e.grams}g · {Math.round(m.protein)}P · {Math.round(m.carbs)}C · {Math.round(m.fat)}F
                </span>
              </div>
              <span className={`badge ${isOop ? 'badge-orange' : 'badge-blue'}`}>
                {Math.round(m.calories)} kcal
              </span>
            </div>
          )
        })}
        {entries.length > 0 && (
          <p className="text-[10px] text-t3 pt-2">
            {Math.round(total.calories)} kcal · {Math.round(total.protein)}P · {Math.round(total.carbs)}C · {Math.round(total.fat)}F
          </p>
        )}
        <button className="add-row-btn" onClick={onAdd}>+ Add item</button>
      </div>
    </div>
  )
}

function AddFoodSheet({ slot, date, foods, onClose }) {
  const [search,    setSearch]    = useState('')
  const [sel,       setSel]       = useState(null)
  const [grams,     setGrams]     = useState('100')
  const [creating,  setCreating]  = useState(false)

  // New food form state
  const [newName, setNewName] = useState('')
  const [newCal,  setNewCal]  = useState('')
  const [newProt, setNewProt] = useState('')
  const [newCarb, setNewCarb] = useState('')
  const [newFat,  setNewFat]  = useState('')

  const filtered = foods.filter(f => f.name.toLowerCase().includes(search.toLowerCase()))

  const log = async () => {
    await db.foodEntries.add({ date, slot, foodId: sel.id, grams: parseFloat(grams) || 100 })
    onClose()
  }

  const createAndSelect = async () => {
    if (!newName.trim()) return
    const foodId = await db.foods.add({
      name:            newName.trim(),
      caloriesPer100g: parseFloat(newCal)  || 0,
      proteinPer100g:  parseFloat(newProt) || 0,
      carbsPer100g:    parseFloat(newCarb) || 0,
      fatPer100g:      parseFloat(newFat)  || 0,
      isCustom: true,
      addedViaPhoto: false,
    })
    // Fetch the newly created food and select it
    const created = await db.foods.get(foodId)
    setSel(created)
    setCreating(false)
  }

  // ── Create new food form ──
  if (creating) {
    return (
      <div className="fixed inset-0 bg-bg0/95 z-20 flex flex-col max-w-md mx-auto">
        <div className="flex items-center gap-3 p-4 border-b border-white/[0.07]">
          <button onClick={() => setCreating(false)} className="text-t2 text-xl">‹</button>
          <h2 className="text-[16px] font-semibold text-t1">New food item</h2>
        </div>
        <div className="flex flex-col flex-1 overflow-y-auto p-4 gap-3">
          <div>
            <label className="text-[11px] text-t3 font-medium block mb-1.5">Food name</label>
            <input className="input-field" placeholder="e.g. Avocado toast" value={newName}
              onChange={e => setNewName(e.target.value)} autoFocus/>
          </div>
          <p className="text-[11px] text-t3">Enter values per 100g:</p>
          {[
            ['Calories (kcal)', newCal,  setNewCal],
            ['Protein (g)',     newProt, setNewProt],
            ['Carbs (g)',       newCarb, setNewCarb],
            ['Fat (g)',         newFat,  setNewFat],
          ].map(([label, val, setter]) => (
            <div key={label} className="flex items-center justify-between gap-4">
              <label className="text-[13px] text-t2 flex-1">{label}</label>
              <input type="number" className="input-field w-24 text-right"
                placeholder="0" value={val} onChange={e => setter(e.target.value)}/>
            </div>
          ))}
          <div className="mt-auto pt-4">
            <button className="btn-primary" disabled={!newName.trim()} onClick={createAndSelect}>
              Save &amp; continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Gram entry after selecting a food ──
  if (sel) {
    return (
      <div className="fixed inset-0 bg-bg0/95 z-20 flex flex-col max-w-md mx-auto">
        <div className="flex items-center gap-3 p-4 border-b border-white/[0.07]">
          <button onClick={() => setSel(null)} className="text-t2 text-xl">‹</button>
          <h2 className="text-[16px] font-semibold text-t1">Add to {slot}</h2>
        </div>
        <div className="flex flex-col flex-1 p-4 gap-4">
          <div className="text-center pt-4">
            <h3 className="text-[18px] font-bold text-t1">{sel.name}</h3>
            <p className="text-[12px] text-t3 mt-1">{Math.round(sel.caloriesPer100g)} kcal per 100g</p>
          </div>
          <div className="card-inner flex items-center justify-between">
            <span className="text-t2 text-[14px]">Grams</span>
            <input type="number" value={grams} onChange={e => setGrams(e.target.value)}
              className="bg-transparent text-right text-[22px] font-bold text-t1 w-24 focus:outline-none"
              autoFocus/>
          </div>
          {(() => {
            const g = parseFloat(grams) || 0
            const m = macros(sel, g)
            return (
              <div className="card space-y-2">
                {[['Calories', m.calories, '#3B8FF5','kcal'],
                  ['Protein',  m.protein,  '#3B8FF5','g'],
                  ['Carbs',    m.carbs,    '#F5923B','g'],
                  ['Fat',      m.fat,      '#22C98A','g'],
                ].map(([l,v,c,u]) => (
                  <div key={l} className="flex justify-between items-center">
                    <span className="text-t2 text-[13px]">{l}</span>
                    <span className="font-bold text-[15px]" style={{color:c}}>{v.toFixed(1)} {u}</span>
                  </div>
                ))}
              </div>
            )
          })()}
          <div className="mt-auto flex gap-3">
            <button className="btn-ghost flex-1" onClick={() => setSel(null)}>Back</button>
            <button className="btn-primary flex-1" onClick={log}>Log {grams}g</button>
          </div>
        </div>
      </div>
    )
  }

  // ── Search / default view ──
  return (
    <div className="fixed inset-0 bg-bg0/95 z-20 flex flex-col max-w-md mx-auto">
      <div className="flex items-center gap-3 p-4 border-b border-white/[0.07]">
        <button onClick={onClose} className="text-t2 text-xl">✕</button>
        <h2 className="text-[16px] font-semibold text-t1">Add to {slot}</h2>
      </div>
      <div className="flex flex-col flex-1 overflow-hidden p-4 gap-3">
        <input className="input-field" placeholder="Search food…" value={search}
          onChange={e => setSearch(e.target.value)} autoFocus/>
        <div className="flex-1 overflow-y-auto space-y-1">
          {filtered.map(f => (
            <button key={f.id} onClick={() => setSel(f)}
              className="w-full text-left card-inner p-3 hover:border-accent/40 transition-colors">
              <p className="text-[14px] font-medium text-t1">{f.name}</p>
              <p className="text-[11px] text-t3 mt-0.5">
                {Math.round(f.caloriesPer100g)} kcal · {f.proteinPer100g}P · {f.carbsPer100g}C · {f.fatPer100g}F per 100g
              </p>
            </button>
          ))}

          {/* Always show create option, highlighted when no results */}
          <button onClick={() => { setCreating(true); setNewName(search) }}
            className={`w-full text-left p-3 rounded-md border transition-colors flex items-center gap-3
              ${filtered.length === 0
                ? 'border-accent/40 bg-accent/10 text-accent'
                : 'border-white/[0.06] bg-bg2 text-t3 hover:border-accent/30 hover:text-accent'}`}>
            <span className="text-lg">＋</span>
            <div>
              <p className="text-[13px] font-medium">
                {filtered.length === 0 && search
                  ? `Create "${search}"`
                  : 'Create new food item'}
              </p>
              <p className="text-[11px] opacity-70">Add custom macros manually</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}