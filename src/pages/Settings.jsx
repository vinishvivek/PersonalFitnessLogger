// src/pages/Settings.jsx
import { useState, useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getAISettings, saveAISettings } from '../db/db'

export default function Settings() {
  const profile = useLiveQuery(() => db.profile.toArray().then(r => r[0]))

  const [name,       setName]       = useState('')
  const [calGoal,    setCalGoal]    = useState('')
  const [protGoal,   setProtGoal]   = useState('')
  const [carbGoal,   setCarbGoal]   = useState('')
  const [fatGoal,    setFatGoal]    = useState('')
  const [waterGoal,  setWaterGoal]  = useState('')
  const [provider,   setProvider]   = useState('anthropic')
  const [apiKey,     setApiKey]     = useState('')
  const [keyVisible, setKeyVisible] = useState(false)
  const [saved,      setSaved]      = useState(false)
  const [testing,    setTesting]    = useState(false)
  const [testResult, setTestResult] = useState(null)

  useEffect(() => {
    if (!profile) return
    setName(profile.name || '')
    setCalGoal(String(profile.calorieGoal || 2200))
    setProtGoal(String(profile.proteinGoal || 160))
    setCarbGoal(String(profile.carbGoal || 220))
    setFatGoal(String(profile.fatGoal || 70))
    setWaterGoal(String(profile.waterGoalMl || 2500))
  }, [profile])

  useEffect(() => {
    getAISettings().then(s => {
      setProvider(s.provider || 'anthropic')
      setApiKey(s.apiKey || '')
    })
  }, [])

  const saveAll = async () => {
    if (!profile) return
    await db.profile.update(profile.id, {
      name,
      calorieGoal: parseInt(calGoal)  || 2200,
      proteinGoal: parseInt(protGoal) || 160,
      carbGoal:    parseInt(carbGoal) || 220,
      fatGoal:     parseInt(fatGoal)  || 70,
      waterGoalMl: parseInt(waterGoal)|| 2500,
    })
    await saveAISettings(provider, apiKey)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const testKey = async () => {
    setTesting(true); setTestResult(null)
    try {
      const res  = await fetch('/api/identify-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey, type: 'text', description: 'a banana' }),
      })
      const data = await res.json()
      setTestResult(data.name ? 'ok' : 'fail')
    } catch {
      setTestResult('fail')
    } finally {
      setTesting(false)
    }
  }

  const providerInfo = {
    anthropic: { label:'Anthropic (Claude)', model:'claude-sonnet-4-20250514', url:'https://console.anthropic.com/settings/keys', prefix:'sk-ant-', color:'#F5923B', emoji:'🟠' },
    openai:    { label:'OpenAI (GPT-4o)',     model:'gpt-4o',                   url:'https://platform.openai.com/api-keys',        prefix:'sk-',     color:'#22C98A', emoji:'🟢' },
  }
  const pi = providerInfo[provider]

  return (
    <div className="px-4 pb-12">
      <h1 className="text-[20px] font-bold text-t1 pt-4 pb-2">Settings</h1>

      {/* AI Provider */}
      <span className="sec-label">AI provider</span>
      <div className="card space-y-4">
        <div className="flex gap-2">
          {Object.entries(providerInfo).map(([key, info]) => (
            <button key={key} onClick={() => { setProvider(key); setTestResult(null) }}
              className="flex-1 py-2.5 rounded-md text-[13px] font-semibold transition-all flex items-center justify-center gap-2 border"
              style={provider === key
                ? { background:`${info.color}22`, borderColor:`${info.color}60`, color: info.color }
                : { background:'#222', borderColor:'rgba(255,255,255,0.06)', color:'#555' }}>
              {info.emoji} {info.label.split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="card-inner space-y-1 text-[12px]">
          <div className="flex justify-between">
            <span className="text-t3">Provider</span>
            <span className="text-t1 font-medium">{pi.label}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-t3">Model</span>
            <span className="text-t1 font-medium font-mono">{pi.model}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-t3">Get API key</span>
            <a href={pi.url} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
              {pi.url.replace('https://','').split('/')[0]} ↗
            </a>
          </div>
        </div>

        <div>
          <label className="text-[11px] text-t3 font-medium block mb-1.5">
            API Key <span className="font-normal">(stored locally on your device only)</span>
          </label>
          <div className="relative">
            <input type={keyVisible ? 'text' : 'password'}
              className="input-field pr-10 font-mono text-[12px]"
              placeholder={`${pi.prefix}…`}
              value={apiKey}
              onChange={e => { setApiKey(e.target.value); setTestResult(null) }}/>
            <button onClick={() => setKeyVisible(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-t3 text-[16px]">
              {keyVisible ? '🙈' : '👁️'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={testKey} disabled={!apiKey || testing}
            className={`flex-1 py-2.5 rounded-md text-[13px] font-semibold border transition-all
              ${apiKey ? 'bg-bg3 text-t2 border-white/10 hover:border-accent/40' : 'bg-bg3 text-t3 border-white/[0.04] cursor-not-allowed'}`}>
            {testing ? 'Testing…' : 'Test connection'}
          </button>
          {testResult === 'ok'   && <span className="text-green  text-[13px] font-semibold">✓ Connected</span>}
          {testResult === 'fail' && <span className="text-danger text-[13px] font-semibold">✗ Failed — check key</span>}
        </div>

        <p className="text-[11px] text-t3 leading-relaxed">
          Your API key is stored only in your browser's IndexedDB and sent per-request via a serverless function. It is never logged or stored on any server.
        </p>
      </div>

      {/* Profile */}
      <span className="sec-label">Profile</span>
      <div className="card">
        <label className="text-[11px] text-t3 font-medium block mb-1.5">Name</label>
        <input className="input-field" value={name} onChange={e => setName(e.target.value)}/>
      </div>

      {/* Goals */}
      <span className="sec-label">Daily goals</span>
      <div className="card space-y-3">
        {[
          ['Calorie goal (kcal)', calGoal,   setCalGoal],
          ['Protein goal (g)',    protGoal,  setProtGoal],
          ['Carb goal (g)',       carbGoal,  setCarbGoal],
          ['Fat goal (g)',        fatGoal,   setFatGoal],
          ['Water goal (ml)',     waterGoal, setWaterGoal],
        ].map(([label, val, setter]) => (
          <div key={label} className="flex items-center justify-between gap-4">
            <label className="text-[13px] text-t2 flex-1">{label}</label>
            <input type="number" className="input-field w-24 text-right"
              value={val} onChange={e => setter(e.target.value)}/>
          </div>
        ))}
      </div>

      <button onClick={saveAll}
        className={`btn-primary mt-4 transition-all ${saved ? '!bg-green' : ''}`}>
        {saved ? '✓ Saved' : 'Save settings'}
      </button>

      {/* Danger zone */}
      <span className="sec-label mt-6">Data</span>
      <div className="card space-y-2">
        <button onClick={async () => {
          if (window.confirm('Clear all food entries? Cannot be undone.'))
            await db.foodEntries.clear()
        }} className="w-full py-2.5 text-[13px] text-danger border border-danger/20 rounded-md bg-danger/5 hover:bg-danger/10 transition-colors">
          Clear all food entries
        </button>
        <button onClick={async () => {
          if (window.confirm('Clear all workout data? Cannot be undone.'))
            await Promise.all([db.sessions.clear(), db.exercises.clear(), db.sets.clear()])
        }} className="w-full py-2.5 text-[13px] text-danger border border-danger/20 rounded-md bg-danger/5 hover:bg-danger/10 transition-colors">
          Clear all workout data
        </button>
      </div>
    </div>
  )
}