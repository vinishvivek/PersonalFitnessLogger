// src/components/Layout.jsx
import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/dashboard', label: 'Today',    icon: '⊞' },
  { to: '/food',      label: 'Food',     icon: '🥗' },
  { to: '/workout',   label: 'Workout',  icon: '🏋️' },
  { to: '/body',      label: 'Body',     icon: '📏' },
  { to: '/settings',  label: 'Settings', icon: '⚙️' },
]

export default function Layout() {
  return (
    <div className="flex flex-col h-full max-w-md mx-auto">
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
      <nav className="flex-shrink-0 border-t border-white/[0.07] bg-bg0 flex pb-safe">
        {tabs.map(t => (
          <NavLink key={t.to} to={t.to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-1 py-3 text-[10px] font-medium transition-colors
               ${isActive ? 'text-accent' : 'text-t3'}`
            }
          >
            <span className="text-xl leading-none">{t.icon}</span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function CalorieRing({ consumed, goal }) {
  const pct = Math.min(consumed / Math.max(goal, 1), 1)
  const r = 30, circ = 2 * Math.PI * r
  const dash = circ * pct
  return (
    <svg width="72" height="72" viewBox="0 0 72 72">
      <defs>
        <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B8FF5"/>
          <stop offset="100%" stopColor="#6BADF7"/>
        </linearGradient>
      </defs>
      <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7"/>
      <circle cx="36" cy="36" r={r} fill="none" stroke="url(#rg)" strokeWidth="7"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform="rotate(-90 36 36)" style={{transition:'stroke-dasharray .5s ease'}}/>
      <text x="36" y="41" textAnchor="middle" fontSize="12" fontWeight="700" fill="#6BADF7">
        {Math.round(pct * 100)}%
      </text>
    </svg>
  )
}

export function MetricCard({ label, value, unit, sub, subColor, progress, color='#3B8FF5' }) {
  return (
    <div className="card-inner flex flex-col gap-1">
      <span className="text-[11px] text-t3 font-medium">{label}</span>
      <div className="flex items-baseline gap-1">
        <span className="text-[22px] font-bold leading-none text-t1">{value}</span>
        {unit && <span className="text-[12px] text-t3">{unit}</span>}
      </div>
      <span className="text-[11px]" style={{ color: subColor || '#555555' }}>{sub}</span>
      {progress != null && (
        <div className="h-1 bg-bg3 rounded-full overflow-hidden mt-1">
          <div className="h-full rounded-full transition-all"
            style={{ width:`${Math.min(progress*100,100)}%`, background: color }}/>
        </div>
      )}
    </div>
  )
}