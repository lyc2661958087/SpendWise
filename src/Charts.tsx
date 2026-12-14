import { useState } from 'react'
import { yuan } from './calculations'
import type { Option, Trend } from './types'

export const colors = ['#236746', '#bd6a32', '#829775', '#8c759b', '#749399']

export function CostBars({ options }: { options: Option[] }) {
  const best = Math.min(...options.map(o => o.value))
  const negative = Math.min(0, best)
  const maximum = Math.max(0, ...options.map(o => o.value))
  const extent = maximum - negative || 1
  const axis = -negative / extent * 100
  return <div className="cost-bars">
    {options.map((option, i) => <div className="cost-row" key={i}>
      <div className="cost-label"><span>{option.label} {options.length > 1 && option.value === best && <small className="low-tag">最低</small>}</span><strong>{yuan(option.value)}</strong></div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: Math.max(Math.abs(option.value) / extent * 100, .5) + '%', left: (option.value < 0 ? axis + option.value / extent * 100 : axis) + '%', backgroundColor: colors[i % colors.length] }}>
          {option.parts?.map((part, j) => <span key={part.label} title={part.label + ' ' + yuan(part.value)} style={{ flex: part.value, background: j ? '#f2b26c' : undefined }} />)}
        </div>
      </div>
    </div>)}
    {options.some(o => o.parts?.some(p => p.label === '额外支出' && p.value > 0)) && <div className="legend"><span><i style={{ background: '#f2b26c' }} /> 超出全款部分</span></div>}
  </div>
}

export function TrendChart({ trend }: { trend: Trend }) {
  const [hover, setHover] = useState<number | null>(null)
  const points = trend.points
  const values = points.flatMap(p => p.values)
  const min = Math.min(0, ...values)
  const max = Math.max(1, ...values)
  const right = 552
  const left = 62
  const top = 15
  const bottom = 153
  const last = points.at(-1)!.x || 1
  const x = (n: number) => left + n / last * (right - left)
  const y = (n: number) => bottom - (n - min) / (max - min) * (bottom - top)
  const current = points.find(p => p.x === hover) ?? points.find(p => p.x === trend.current) ?? points[0]
  const tick = (value: number) => Math.abs(value) >= 1000 ? (value / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(value).toString()
  return <div className="trend">
    <svg viewBox="0 0 576 191" role="img" aria-label={'成本随' + trend.xLabel + '变化的折线图'} onPointerMove={event => {
      const screen = event.currentTarget.getBoundingClientRect()
      const relative = (event.clientX - screen.left) / screen.width * 576
      const value = (relative - left) / (right - left) * last
      setHover(points.reduce((best, point) => Math.abs(point.x - value) < Math.abs(best.x - value) ? point : best).x)
    }} onPointerLeave={() => setHover(null)}>
      {[0, .25, .5, .75, 1].map(t => {
        const value = min + t * (max - min)
        return <g key={t}><line x1={left} x2={right} y1={y(value)} y2={y(value)} className="chart-grid" /><text x={left - 9} y={y(value) + 4} textAnchor="end">{tick(value)}</text></g>
      })}
      {[0, .25, .5, .75, 1].map(t => <text key={t} textAnchor="middle" x={x(last * t)} y={bottom + 24}>{tick(last * t)}</text>)}
      <line x1={x(current.x)} x2={x(current.x)} y1={top} y2={bottom} stroke="#aeb7a6" strokeDasharray="4 4" />
      {trend.labels.map((label, i) => <g key={label + i}>
        <polyline points={points.map(point => x(point.x) + ',' + y(point.values[i])).join(' ')} fill="none" stroke={colors[i]} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(current.x)} cy={y(current.values[i])} r="5" fill={colors[i]} stroke="white" strokeWidth="2" />
      </g>)}
    </svg>
    <div className="trend-caption"><strong>{current.x} {trend.xLabel}</strong><div className="legend">{trend.labels.map((label, i) => <span key={label + i}><i style={{ background: colors[i] }} />{label} <b>{yuan(current.values[i])}</b></span>)}</div></div>
  </div>
}

