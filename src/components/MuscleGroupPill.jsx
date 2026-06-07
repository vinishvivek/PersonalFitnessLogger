// src/components/MuscleGroupPill.jsx
import { GROUP_COLORS } from '../db/db'

export function MuscleGroupPill({ group }) {
  const c = GROUP_COLORS[group] || '#888'
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold"
      style={{ color: c, background: `${c}1F` }}>
      {group.charAt(0).toUpperCase() + group.slice(1)}
    </span>
  )
}

export function TrendBadge({ pct }) {
  const up = pct > 0, flat = pct === 0
  return (
    <span className={`text-[10px] font-bold px-2 py-1 rounded-full
      ${flat ? 'bg-bg3 text-t3' : up ? 'bg-green/15 text-green' : 'bg-danger/15 text-danger'}`}>
      {flat ? '→ 0%' : up ? `↑ +${Math.round(pct)}%` : `↓ ${Math.round(pct)}%`}
    </span>
  )
}