// src/pages/CameraSheet.jsx
import { useState, useRef, useEffect } from 'react'
import { db, todayKey, getAISettings } from '../db/db'

export default function CameraSheet({ date, onClose }) {
  const [msgs,       setMsgs]       = useState([
    { id: 1, from: 'ai', text: "Hey! Take or upload a photo of your food and I'll identify it, estimate macros, and save it to your database." }
  ])
  const [input,      setInput]      = useState('')
  const [loading,    setLoading]    = useState(false)
  const [estimate,   setEstimate]   = useState(null)
  const [aiSettings, setAiSettings] = useState({ provider: 'anthropic', apiKey: '' })
  const fileRef   = useRef()
  const bottomRef = useRef()

  useEffect(() => { getAISettings().then(setAiSettings) }, [])

  const add = (msg) => setMsgs(prev => [...prev, { id: Date.now() + Math.random(), ...msg }])
  const scrollDown = () => setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)

  const identify = async (body) => {
    // Re-fetch settings fresh at call time in case state hasn't updated yet
    const settings = await getAISettings()
      console.log('AI Settings:', settings) // ADD THIS LINE
    setLoading(true)
    try {
      const res  = await fetch('/api/identify-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, provider: settings.provider || 'anthropic', apiKey: settings.apiKey || '' }),
      })
      const data = await res.json()
      setEstimate(data)
      add({ from: 'ai', text: "Found it! Here's what I see:", estimate: data })
    } catch {
      add({ from: 'ai', text: "Sorry, I couldn't identify that. Try a clearer photo or describe the food below." })
    } finally {
      setLoading(false); scrollDown()
    }
  }



  const handlePhoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    add({ from: 'user', text: `📷 ${file.name}` })
    const reader = new FileReader()
    reader.onload = () => {
      const b64 = reader.result.split(',')[1]
      identify({ type: 'image', imageBase64: b64, mimeType: file.type })
    }
    reader.readAsDataURL(file)
    scrollDown()
  }

  const handleText = async () => {
    if (!input.trim()) return
    add({ from: 'user', text: input })
    const q = input; setInput('')
    scrollDown()
    await identify({ type: 'text', description: q })
  }

  const saveAndLog = async () => {
    if (!estimate) return
    const foodId = await db.foods.add({
      name:             estimate.name,
      caloriesPer100g:  estimate.caloriesPer100g,
      proteinPer100g:   estimate.proteinPer100g,
      carbsPer100g:     estimate.carbsPer100g,
      fatPer100g:       estimate.fatPer100g,
      isCustom:         true,
      addedViaPhoto:    true,
    })
    await db.foodEntries.add({ date, slot: 'Snacks', foodId, grams: estimate.servingGrams })
    add({ from: 'ai', text: `Done ✓ ${estimate.name} saved and logged under Snacks.` })
    setEstimate(null); scrollDown()
  }

  return (
    <div className="fixed inset-0 bg-bg0 z-30 flex flex-col max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-white/[0.07] flex-shrink-0">
        <button onClick={onClose} className="text-t2 text-xl">✕</button>
        <h2 className="text-[16px] font-semibold text-t1">Add food via photo</h2>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[82%] px-3 py-2.5 text-[13px] leading-relaxed
              ${m.from === 'user'
                ? 'bg-accent text-white rounded-[18px] rounded-br-[4px]'
                : 'bg-bg2 text-t1 rounded-[18px] rounded-bl-[4px] border border-white/[0.07]'}`}>
              {m.text}
              {m.estimate && (
                <EstimateCard est={m.estimate} onSave={saveAndLog}
                  onEdit={() => add({ from: 'ai', text: 'Sure — tell me what to adjust.' })}/>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-bg2 border border-white/[0.07] rounded-[18px] rounded-bl-[4px] px-4 py-3 text-[13px] text-t3">
              Identifying…
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>

      {/* Input bar */}
      <div className="border-t border-white/[0.07] p-3 flex gap-2 items-center flex-shrink-0">
        <input ref={fileRef} type="file" accept="image/*" capture="environment"
          className="hidden" onChange={handlePhoto}/>
        <button onClick={() => fileRef.current?.click()}
          className="w-10 h-10 rounded-full bg-bg2 flex items-center justify-center text-xl flex-shrink-0">
          📷
        </button>
        <input className="flex-1 input-field" placeholder="Or describe the food…"
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleText()}/>
        <button onClick={handleText}
          className={`w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0 transition-colors ${input ? 'bg-accent' : 'bg-bg3'}`}>
          ↑
        </button>
      </div>
    </div>
  )
}

function EstimateCard({ est, onSave, onEdit }) {
  return (
    <div className="mt-2.5 bg-bg3 rounded-md p-3 border border-white/[0.07]">
      <p className="font-semibold text-t1 text-[14px]">{est.name}</p>
      <p className="text-[11px] text-t3 mt-0.5">per {est.servingGrams}g serving</p>
      <div className="grid grid-cols-4 gap-1.5 mt-2">
        {[
          [Math.round((est.caloriesPer100g || 0) * (est.servingGrams || 0) / 100) + '', 'kcal',    '#3B8FF5'],
          [Math.round((est.proteinPer100g  || 0) * (est.servingGrams || 0) / 100) + 'g', 'protein', '#3B8FF5'],
          [Math.round((est.carbsPer100g    || 0) * (est.servingGrams || 0) / 100) + 'g', 'carbs',   '#F5923B'],
          [Math.round((est.fatPer100g      || 0) * (est.servingGrams || 0) / 100) + 'g', 'fat',     '#22C98A'],
        ].map(([v, l, c]) => (
          <div key={l} className="bg-bg2 rounded p-1.5 text-center">
            <p className="font-bold text-[13px]" style={{color:c}}>{v}</p>
            <p className="text-[9px] text-t3">{l}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2 mt-2.5">
        <button onClick={onSave}
          className="flex-1 py-2 bg-accent text-white text-[12px] font-semibold rounded-sm">
          Save & log
        </button>
        <button onClick={onEdit}
          className="flex-1 py-2 bg-bg2 text-t2 text-[12px] rounded-sm border border-white/10">
          Edit values
        </button>
      </div>
    </div>
  )
}