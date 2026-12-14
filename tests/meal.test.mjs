import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateDraft } from '../src/meal.ts'

const draft = {
  id: 'buffet',
  values: { price: 159, extra: 10, normal: 120, drinks: 5, people: 3 },
  plans: [],
  meal: { mode: 'menu', items: [
    { id: 'steak', name: '牛排', price: 68, quantity: 2, category: '肉类', art: 'steak' },
    { id: 'shrimp', name: '鲜虾', price: 43.39, quantity: 1, category: '海鲜', art: 'shrimp' },
  ] },
}
const totals = draft => calculateDraft(draft).options.map(option => option.value)

test('全桌选菜金额只计一次，并按人数加上人均点餐附加费', () => {
  assert.deepEqual(totals(draft), [507, 194.39])
})
test('手动预算及旧版保存的报告使用原有的人均预算', () => {
  assert.deepEqual(totals({ ...draft, meal: { ...draft.meal, mode: 'manual' } }), [507, 375])
  assert.deepEqual(totals({ ...draft, meal: undefined }), [507, 375])
})
