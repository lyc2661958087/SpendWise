import type { ScenarioId } from './types.ts'

export type Extracted = { key: string; label: string; value: string; evidence: string; scope: 'values' | 'plans' | 'notes' }
type Rule = [key: string, label: string, pattern: RegExp, scope?: Extracted['scope']]

const price = '(?:¥|￥)?(\\d+(?:\\.\\d{1,2})?)(?:元|RMB|CNY)?'
const amount = (label: string) => new RegExp('(?:' + label + ')[:：]?' + price, 'i')
const quantity = (label: string, unit: string) => new RegExp('(?:' + label + ')[:：]?(\\d+(?:\\.\\d+)?)' + unit, 'i')
const rules: Partial<Record<ScenarioId, Rule[]>> = {
  prepaid: [
    ['price', '套餐金额', amount('套餐金额|年卡价|健身卡|课程价格|套餐价')],
    ['limit', '包含次数', quantity('包含|共计|套餐次数|限用', '次')],
    ['months', '套餐有效期', quantity('有效期|有效期限|期限', '个?月')],
    ['single', '按次价格', amount('按次价格|单次|按次付费')],
    ['extra', '其他费用', amount('其他费用|开卡费|工本费')],
  ],
  subscription: [
    ['month', '月卡价格', amount('月卡|月费')],
    ['quarter', '季卡价格', amount('季卡|季费')],
    ['year', '年卡价格', amount('年卡|年费')],
  ],
  mobile: [
    ['price', '优惠月费', amount('优惠月费|(?<!原)月费|月租'), 'plans'],
    ['regular', '恢复后的月费', amount('恢复后的月费|恢复价|原月费'), 'plans'],
    ['data', '包含流量', quantity('包含流量|流量', '(?:GB|G)(?![a-z])'), 'plans'],
    ['calls', '包含通话', quantity('包含通话|通话', '分钟'), 'plans'],
    ['promo', '优惠时间', quantity('优惠期限|优惠期|优惠时间', '个?月'), 'plans'],
    ['contract', '合约时间', quantity('合约期|合约期限', '个?月'), 'plans'],
    ['dataRate', '超出流量单价', new RegExp('超出流量(?:单价)?[:：]?' + price + '/(?:GB|G)', 'i'), 'plans'],
    ['callRate', '超出通话单价', new RegExp('超出通话(?:单价)?[:：]?' + price + '/分钟', 'i'), 'plans'],
  ],
  beauty: [
    ['price', '实付金额', amount('实付金额|实付|充值金额|充值|套餐价格')],
    ['bonus', '赠送金额', amount('赠送金额|赠送|加赠')],
    ['single', '服务单价', amount('服务单价|单次护理|单次价格')],
    ['count', '套餐服务次数', quantity('服务次数|包含|护理', '次')],
    ['months', '有效期', quantity('有效期|有效期限', '个?月')],
  ],
  inspection: [
    ['price', '二手交易价格', amount('二手交易价格|交易价|二手价|售价|到手价|标价')],
    ['model', '商品型号 / 描述', /(?:商品型号|商品描述|型号)[:：](.+)/i, 'notes'],
    ['reference', '同类商品参考价', amount('同类商品参考价|参考价')],
    ['repair', '预计维修费用', amount('预计维修费(?:用)?')],
  ],
  discount: [
    ['price', '原计划商品金额', amount('原计划商品金额|原计划|原订单金额|商品小计')],
    ['threshold', '满减门槛', new RegExp('满' + price + '减')],
    ['discount', '满减金额', new RegExp('满(?:¥|￥)?\\d+(?:\\.\\d+)?元?减' + price)],
    ['extra', '为凑单额外加购', amount('额外加购|凑单金额|凑单商品')],
    ['delivery', '两单相同运费', amount('运费|配送费')],
  ],
  buffet: [
    ['price', '自助餐人均价格', amount('自助餐人均价格|自助餐价格|自助餐|自助价|成人价')],
    ['extra', '自助餐人均附加费', amount('自助餐人均附加费|人均附加费|自助餐附加费')],
    ['normal', '普通点餐人均预算', amount('普通点餐人均|普通点餐|点餐预算')],
  ],
  installment: [
    ['price', '一次性付款价格', amount('一次性付款价格|一次性付款|全款价格|全款|商品总价')],
    ['down', '首付金额', amount('首付金额|首付'), 'plans'],
    ['terms', '分期期数', quantity('分期期数|分期|期数|共', '期'), 'plans'],
    ['payment', '每期金额', amount('每期金额|每期|月供'), 'plans'],
    ['fee', '总手续费', amount('总手续费|手续费合计'), 'plans'],
    ['tail', '期末尾款', amount('期末尾款|尾款'), 'plans'],
  ],
  hotel: [
    ['rate', '每晚房价', amount('每晚房价|每晚|房价'), 'plans'],
    ['cleaning', '清洁费', amount('清洁费'), 'plans'],
    ['service', '服务费', amount('服务费'), 'plans'],
    ['tax', '税费', amount('税费'), 'plans'],
    ['deposit', '可退还押金', amount('可退还押金|可退押金'), 'plans'],
    ['nights', '入住晚数', quantity('入住晚数|入住|共', '晚')],
    ['cancellation', '取消规则', /取消规则[:：](.+)/, 'notes'],
  ],
  tickets: [
    ['price', '套票价格', amount('套票价格|套票|联票')],
    ['extra', '套票必要附加费', amount('套票必要附加费|附加费')],
    ['days', '套票有效期', quantity('有效期|有效期限', '天')],
  ],
}

export function extractFields(id: ScenarioId, text: string): Extracted[] {
  const lines = text.normalize('NFKC').split(/\r?\n/).filter(line => line.trim())
  return (rules[id] ?? []).flatMap(([key, label, pattern, scope = 'values']) => {
    for (const line of lines) {
      const normalized = line.replace(/(\d),(?=\d{3}\b)/g, '$1').replace(scope === 'notes' ? /(?<=[\p{Script=Han}])\s+|\s+(?=[\p{Script=Han}]|:)/gu : /\s+/g, '')
      const match = normalized.match(pattern)
      if (match) return [{ key, label, value: match[1].trim(), evidence: line.trim(), scope }]
    }
    return []
  })
}
