// src/components/TrendChart.jsx
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
         ResponsiveContainer, PieChart, Pie, Cell, Area, AreaChart } from 'recharts'

export function TrendLine({ data, color='#3B8FF5', height=90 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{top:4,right:4,left:-24,bottom:0}}>
        <defs>
          <linearGradient id={`g${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.25}/>
            <stop offset="100%" stopColor={color} stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{fill:'#555',fontSize:9}} axisLine={false} tickLine={false}/>
        <YAxis tick={{fill:'#555',fontSize:9}} axisLine={false} tickLine={false} domain={['auto','auto']}/>
        <Tooltip
          contentStyle={{background:'#1A1A1A',border:'1px solid rgba(255,255,255,0.07)',borderRadius:8,fontSize:12}}
          labelStyle={{color:'#888'}} itemStyle={{color}}/>
        <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2}
          fill={`url(#g${color.replace('#','')})`} dot={{r:2,fill:color}} activeDot={{r:4}}/>
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function CalorieBar({ data, goal, height=90 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{top:4,right:4,left:-24,bottom:0}}>
        <XAxis dataKey="label" tick={{fill:'#555',fontSize:9}} axisLine={false} tickLine={false}/>
        <YAxis tick={{fill:'#555',fontSize:9}} axisLine={false} tickLine={false}/>
        <Tooltip
          contentStyle={{background:'#1A1A1A',border:'1px solid rgba(255,255,255,0.07)',borderRadius:8,fontSize:12}}
          labelStyle={{color:'#888'}}/>
        <Bar dataKey="value" radius={[3,3,0,0]}>
          {data.map((d,i) => (
            <Cell key={i} fill={d.value <= goal ? 'rgba(59,143,245,0.6)' : 'rgba(245,146,59,0.7)'}/>
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function MacroDoughnut({ protein, carbs, fat }) {
  const d = [
    { name:'Protein', value: Math.round(protein), color:'#3B8FF5' },
    { name:'Carbs',   value: Math.round(carbs),   color:'#F5923B' },
    { name:'Fat',     value: Math.round(fat),      color:'#22C98A' },
  ]
  return (
    <div className="flex items-center gap-5">
      <PieChart width={110} height={110}>
        <Pie data={d} cx={50} cy={50} innerRadius={32} outerRadius={48} dataKey="value" paddingAngle={2}>
          {d.map((e,i) => <Cell key={i} fill={e.color}/>)}
        </Pie>
      </PieChart>
      <div className="flex flex-col gap-2">
        {d.map(e => (
          <div key={e.name} className="flex items-center gap-2 text-[11px]">
            <span className="w-2 h-2 rounded-[2px] flex-shrink-0" style={{background:e.color}}/>
            <span className="text-t2">{e.name}</span>
            <span className="text-t3 ml-auto pl-4">{e.value}g</span>
          </div>
        ))}
      </div>
    </div>
  )
}