import { calculate, round } from './calculations.ts'
import type { Draft, Meal, MealItem } from './types'

const food: MealItem[] = [
  { id: 'sushi', name: '三文鱼寿司', price: 30, quantity: 1, category: '海鲜', art: 'sushi' },
  { id: 'steak', name: '香煎牛排', price: 68, quantity: 1, category: '肉类', art: 'steak' },
  { id: 'shrimp', name: '鲜虾拼盘', price: 42, quantity: 0, category: '海鲜', art: 'shrimp' },
  { id: 'rice', name: '米饭', price: 6, quantity: 0, category: '主食', art: 'rice' },
  { id: 'cake', name: '草莓蛋糕', price: 26, quantity: 0, category: '甜品', art: 'cake' },
  { id: 'drink', name: '柠檬冰茶', price: 22, quantity: 1, category: '饮料', art: 'drink' },
]

export const sampleMeal = (mode: Meal['mode'] = 'menu'): Meal => ({ mode, items: food.map(item => ({ ...item })) })
export const mealTotal = (items: MealItem[]) => round(items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100)

export function draftValues(draft: Draft) {
  return draft.id === 'buffet' && draft.meal?.mode === 'menu'
    ? { ...draft.values, normal: mealTotal(draft.meal.items) / draft.values.people }
    : draft.values
}

export function calculateDraft(draft: Draft) {
  const result = calculate(draft.id, draftValues(draft), draft.plans)
  if (draft.id !== 'buffet' || draft.meal?.mode !== 'menu') return result
  return { ...result, formula: [
    '自助餐费用 =（人均餐费 + 人均附加费）× 人数。',
    '普通点餐费用 = 本桌菜品金额 + 人均饮料等费用 × 人数。',
    result.formula[1],
  ] }
}
