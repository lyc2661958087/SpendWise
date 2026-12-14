import type { ArtName } from './Art'

export type ScenarioId = 'prepaid' | 'subscription' | 'mobile' | 'beauty' | 'inspection' | 'new-used' | 'rent' | 'warranty' | 'discount' | 'takeout' | 'buffet' | 'installment' | 'hotel' | 'tickets' | 'printing'
export type Values = Record<string, number>
export type Plan = Record<string, number | string | boolean>
export type Metric = { label: string; value: string }
export type Option = { label: string; value: number; parts?: { label: string; value: number }[] }
export type Trend = { xLabel: string; labels: string[]; points: { x: number; values: number[] }[]; current?: number }
export type Result = {
  headline: string
  detail: string
  tone: 'positive' | 'caution' | 'neutral'
  options: Option[]
  metrics: Metric[]
  formula: string[]
  trend?: Trend
  simulation?: string
}
export type InspectionEntry = { status: 'ok' | 'issue' | 'todo'; note: string; photo?: string }
export type MealItem = { id: string; name: string; price: number; quantity: number; category: string; art: ArtName }
export type Meal = { mode: 'menu' | 'manual'; items: MealItem[] }
export type Draft = {
  id: ScenarioId
  values: Values
  plans: Plan[]
  checks: string[]
  notes: Record<string, string>
  kind: string
  inspection: Record<string, InspectionEntry>
  scanFilled?: number
  meal?: Meal
}
export type Saved = { key: string; date: string; draft: Draft }
