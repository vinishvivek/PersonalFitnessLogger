// src/components/WaterGrid.jsx
export function WaterGrid({ consumed, total, onToggle }) {
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {Array.from({ length: total }, (_, i) => {
        const filled = i < consumed
        return (
          <button key={i} onClick={() => onToggle(filled ? i : i + 1)}
            className={`w-9 h-9 rounded-full flex items-center justify-center text-base transition-all
              ${filled
                ? 'bg-accent text-white'
                : 'bg-bg3 text-accent/30 border border-accent/20'}`}>
            💧
          </button>
        )
      })}
    </div>
  )
}