import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractFields } from '../src/ocr-fields.ts'

const get = (id, text) => Object.fromEntries(extractFields(id, text).map(f => [f.key, f.value]))

test('提取健身卡金额与期限，未出现的字段保持空缺', () => {
  assert.deepEqual(get('prepaid', '全 年 健 身 卡 1,999 元\n有效期：12 个月'), { price: '1999', months: '12' })
})
test('从中文标点及空格中提取满减', () => {
  assert.deepEqual(get('discount', '原计划：160 元\n满 200 元减 30 元\n凑单金额 40 元'), { price: '160', threshold: '200', discount: '30', extra: '40' })
})
test('二手识别保留商品型号与交易价，维修记录缺失时不填', () => {
  assert.deepEqual(get('inspection', '商品型号：iPhone 13 / 128GB\n二手交易价格：1800 元'), { price: '1800', model: 'iPhone 13 / 128GB' })
})
test('分期报价区分总价、首付和每期金额', () => {
  assert.deepEqual(get('installment', '一次性付款价格：3000 元\n首付金额：500 元\n分期期数：10 期\n每期金额：280 元'), { price: '3000', down: '500', terms: '10', payment: '280' })
})
test('运营商月费不把原价或超额单价误认为月费', () => {
  assert.deepEqual(get('mobile', '原月费 59 元\n优惠月费 39 元\n超出流量单价 3元/GB'), { price: '39', regular: '59', dataRate: '3' })
})
