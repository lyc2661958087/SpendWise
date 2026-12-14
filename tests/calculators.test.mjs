import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculate } from '../src/calculations.ts'

const money = (result) => result.options.map(option => option.value)

test('预付示例、回本次数与预计停用余值', () => {
  const input = { price: 1200, extra: 0, months: 5, visits: 2, single: 80, limit: 0, stop: 2 }
  const result = calculate('prepaid', input)
  assert.deepEqual(money(result), [1200, 800])
  assert.equal(result.metrics[0].value, '¥120.00')
  assert.equal(result.metrics[1].value, '15 次')
  assert.equal(result.metrics[2].value, '¥720.00')
  assert.deepEqual(money(calculate('prepaid', { ...input, limit: 8, visits: 8 })), [1200, 640])
})

test('凑单示例与原订单独立满足门槛', () => {
  const input = { price: 160, threshold: 200, discount: 30, extra: 40, delivery: 0, coupon: 0 }
  assert.deepEqual(money(calculate('discount', input)), [160, 170])
  assert.deepEqual(money(calculate('discount', { ...input, price: 200 })), [170, 210])
})

test('分期包含首付、尾款和所有费用', () => {
  const plan = { down: 500, terms: 10, payment: 280, fee: 0, extra: 0, tail: 0 }
  assert.deepEqual(money(calculate('installment', { price: 3000 }, [plan])), [3000, 3300])
  assert.deepEqual(money(calculate('installment', { price: 3000 }, [{ ...plan, fee: 21, tail: 100 }])), [3000, 3421])
})

test('自助餐使用正常食量预算', () => {
  const input = { price: 159, extra: 10, normal: 120, drinks: 0, people: 1 }
  assert.deepEqual(money(calculate('buffet', input)), [169, 120])
  assert.deepEqual(money(calculate('buffet', { ...input, people: 2 })), [338, 240])
})

test('租买排除押金并计算交叉点', () => {
  const result = calculate('rent', { price: 200, rate: 30, days: 5, uses: 1, maintenance: 0, resale: 0, fee: 0, deposit: 300 })
  assert.deepEqual(money(result), [150, 200])
  assert.equal(result.metrics[0].value, '6.67 天')
})

test('其他场景的方案金额', () => {
  const cases = [
    ['subscription', { month: 25, quarter: 60, year: 180, duration: 5, frequency: 3 }, [], [125, 120, 180]],
    ['mobile', { data: 30, calls: 120 }, [{ price: 39, data: 20, calls: 100, dataRate: 3, callRate: 0.1, promo: 6, regular: 49 }], [912]],
    ['beauty', { price: 1000, bonus: 300, single: 150, count: 0, visits: 3, months: 6 }, [], [1000, 450]],
    ['inspection', { price: 1800, reference: 2600, repair: 250, extra: 30 }, [], [2080, 2600]],
    ['new-used', { price: 3000, used: 1800, repair: 300, maintenance: 120, newMaintenance: 50, months: 24, extra: 50, newExtra: 0 }, [], [3050, 2270]],
    ['warranty', { price: 3000, warranty: 199, years: 2, repair: 900, probability: 25, coverage: 700 }, [], [225, 249]],
    ['takeout', {}, [{ price: 40, reduction: 8, coupon: 10, delivery: 3, box: 2, service: 1, extra: 0, stack: false }], [36]],
    ['hotel', { nights: 2, cancel: false }, [{ rate: 269, cleaning: 50, service: 10, tax: 13.8, extra: 5, deposit: 300, cancellation: 100 }], [616.8]],
    ['tickets', { price: 110, extra: 10, days: 2 }, [{ name: '甲', price: 70, included: true, planned: true }, { name: '乙', price: 55, included: false, planned: true }, { name: '丙', price: 40, included: true, planned: false }], [125, 175]],
    ['printing', { pages: 100, color: 10, campus: 0.2, campusColor: 1, online: 0.1, onlineColor: 0.6, delivery: 6, printer: 120, ink: 0.05, inkColor: 0.3, maintenance: 2, months: 12 }, [], [336, 252, 234]],
  ]
  for (const [id, input, plans, expected] of cases) assert.deepEqual(money(calculate(id, input, plans)), expected, id)
})

test('零使用量不产生无穷单次费用', () => {
  const result = calculate('prepaid', { price: 1200, extra: 0, months: 12, visits: 0, single: 0, limit: 0, stop: 0 })
  assert.equal(result.metrics[0].value, '—')
  assert.equal(result.metrics[1].value, '—')
})
