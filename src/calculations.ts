import type { Metric, Option, Plan, Result, ScenarioId, Trend, Values } from './types.ts'

export const round = (value: number) => Math.round((Math.abs(value) + Number.EPSILON) * 100) / 100 * Math.sign(value)
export const yuan = (value: number) => (round(value) < 0 ? '-¥' : '¥') + Math.abs(round(value)).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const per = (cost: number, quantity: number) => quantity > 0 ? yuan(cost / quantity) : '—'
const pct = (ratio: number) => round(ratio * 100) + '%'
const metric = (label: string, value: string): Metric => ({ label, value })
const option = (label: string, value: number): Option => ({ label, value: round(value) })
const num = (plan: Plan, key: string) => Number(plan[key])
const title = (plan: Plan, index: number) => String(plan.name || ('方案 ' + String.fromCharCode(65 + index)))

function compare(options: Option[], metrics: Metric[], formula: string[], extra: Partial<Result> = {}): Result {
  const sorted = [...options].sort((a, b) => a.value - b.value)
  const [best, next] = sorted
  const difference = next ? round(next.value - best.value) : 0
  const tied = next && difference === 0
  return {
    headline: tied ? '最低费用持平' : next ? best.label + '更省' : best.label + '费用已算清',
    detail: tied ? sorted.filter(item => item.value === best.value).map(item => item.label).join('、') + '均为 ' + yuan(best.value) + '。' : next ? best.label + '预计 ' + yuan(best.value) + '，比' + next.label + '少 ' + yuan(difference) + '。' : '预计支出 ' + yuan(best.value) + '。',
    tone: tied || !next ? 'neutral' : 'positive',
    options, metrics, formula, ...extra,
  }
}

function curve(max: number, xLabel: string, labels: string[], at: (x: number) => number[], current?: number, edges: number[] = []): Trend {
  const step = Math.max(1, Math.ceil(max / 16))
  const points = Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step)
  const ticks = [...new Set([...points, ...edges, ...(current === undefined ? [] : [current])])]
  return { xLabel, labels, points: ticks.sort((a, b) => a - b).map(x => ({ x, values: at(x).map(round) })), current }
}

export function calculatePrepaid(v: Values): Result {
  const total = round(v.price + v.extra)
  const usesAt = (frequency: number, months = v.months) => Math.min(frequency * months, v.limit || Infinity)
  const uses = usesAt(v.visits)
  const singleTotal = round(v.single * uses)
  const breakeven = v.single > 0 ? Math.ceil(round(total * 100) / round(v.single * 100)) : null
  const remaining = uses ? total * (uses - usesAt(v.visits, Math.min(v.stop, v.months))) / uses : total
  const frequencyExamples = [2, 4, 8].map(freq => freq + ' 次/月 ' + per(total, usesAt(freq))).concat('当前 ' + v.visits + ' 次/月 ' + per(total, uses)).join(' · ')
  return compare([option('预付套餐', total), option('按次购买', singleTotal)], [
    metric('预付实际单次', per(total, uses)),
    metric('持平所需次数', breakeven === null ? '—' : breakeven + ' 次'),
    metric('提前停用对应成本', yuan(remaining)),
    metric('预计实际使用', uses + ' 次'),
  ], ['预计使用次数 = 每月使用次数 × 有效月数，次卡最多计入所含次数。', '预付单次成本 =（套餐金额 + 附加费用）÷ 预计使用次数。', '持平次数 = 套餐总费用 ÷ 按次价格，向上取整。达到持平后，继续使用才可能拉开价差。', '停用对应成本按原计划未使用的占比估算，实际退款按确认的条款处理。'], {
    ...(breakeven !== null && uses < breakeven ? {
      headline: v.limit > 0 && v.limit < breakeven ? '套餐次数不足以回本' : '按次购买更划算',
      detail: '预计用 ' + uses + ' 次，离持平还差 ' + (breakeven - uses) + ' 次。按次购买少花 ' + yuan(total - singleTotal) + '。',
      tone: 'caution' as const,
    } : {}),
    simulation: frequencyExamples + (v.limit ? '。超过套餐包含的次数需另付，比较按套餐覆盖的同等次数计算。' : '。'),
    trend: curve(Math.max(10, v.visits, v.months && breakeven ? Math.ceil(breakeven / v.months) + 1 : 0), '次/月', ['预付套餐', '按次购买'], x => [total, v.single * usesAt(x)], v.visits),
  })
}

export function calculateSubscription(v: Values): Result {
  const options = [option('月卡', v.month * v.duration), option('季卡', v.quarter * Math.ceil(v.duration / 3)), option('年卡', v.year * Math.ceil(v.duration / 12))]
  return compare(options, [
    ...options.map(o => metric(o.label + '每次使用', per(o.value, v.frequency * v.duration * 52 / 12))),
    metric('单张年卡持平月数', v.month ? Math.ceil(round(v.year * 100) / round(v.month * 100)) + ' 个月' : '—'),
  ], ['总费用 = 每个周期价格 × 向上取整（计划月数 ÷ 周期月数）。', '每次费用按每月平均 52 ÷ 12 周估算。'], {
    trend: curve(Math.max(12, v.duration), '个月', ['月卡', '季卡', '年卡'], x => [v.month * x, v.quarter * Math.ceil(x / 3), v.year * Math.ceil(x / 12)], v.duration),
    simulation: '若只用 3 个月，连续买月卡需 ' + yuan(v.month * 3) + '，直接买年卡需 ' + yuan(v.year) + '。',
  })
}

export function calculateMobilePlan(v: Values, plans: Plan[]): Result {
  const metrics: Metric[] = []
  const options = plans.map((plan, index) => {
    const label = title(plan, index)
    const overage = round(Math.max(0, v.data - num(plan, 'data')) * num(plan, 'dataRate') + Math.max(0, v.calls - num(plan, 'calls')) * num(plan, 'callRate'))
    const promo = Math.min(12, num(plan, 'promo'))
    const regular = num(plan, 'regular')
    const current = promo ? num(plan, 'price') : regular
    metrics.push(metric(label + '首月实付', yuan(current + overage)), metric(label + '每月超额', yuan(overage)))
    return option(label, num(plan, 'price') * promo + regular * (12 - promo) + overage * 12)
  })
  return compare(options, metrics, ['每月超额费用 = 超额流量 × 元/GB + 超额通话 × 元/分钟。', '年费按 12 个月计算，优惠期结束后按恢复月费计价。'])
}

export function calculateBeauty(v: Values): Result {
  const credited = round(v.price + v.bonus)
  const limit = v.count || (v.single ? Math.floor(round(credited * 100) / round(v.single * 100)) : Infinity)
  const uses = Math.min(v.visits, limit)
  const regular = round(uses * v.single)
  return compare([option('美容美发套餐', v.price), option('按次付费', regular)], [
    metric('充值等效折扣', credited ? pct(v.price / credited) : '—'),
    metric('实际单次成本', per(v.price, uses)),
    metric('预计可用次数', uses + ' 次'),
    metric('有效期', v.months + ' 个月'),
  ], ['等效折扣 = 实付金额 ÷（实付金额 + 赠送金额）。', '预计次数在有效期内填写，上限取套餐次数，储值方案按余额可购买的完整次数估算。'], {
    simulation: [1, 3, 6].filter(n => n <= limit).map(n => '用 ' + n + ' 次：' + per(v.price, n)).join(' · ') || '当前金额不足以兑换一次服务。',
  })
}

export function calculateSecondhand(v: Values): Result {
  const total = round(v.price + v.repair + v.extra)
  return compare([option('二手交易总成本', total), option('直接购买参考商品', v.reference)], [
    metric('相对参考价优惠', v.reference ? pct((v.reference - v.price) / v.reference) : '—'),
    metric('预计附加成本', yuan(v.repair + v.extra)),
    metric('扣除附加费后的优势', yuan(v.reference - total)),
  ], ['二手交易总成本 = 成交价 + 预计维修费 + 其他交易费用。', '实际价格优势 = 用户填写的参考价 − 二手交易总成本。'])
}

export function calculateNewVsUsed(v: Values): Result {
  const options = [option('购买新品', v.price + v.newMaintenance + v.newExtra), option('购买二手', v.used + v.repair + v.maintenance + v.extra)]
  return compare(options, [metric('初始买价差', yuan(v.price - v.used)), metric('新品每月成本', per(options[0].value, v.months)), metric('二手每月成本', per(options[1].value, v.months))],
    ['持有总成本 = 买价 + 预计维修 + 持有期间累计维护费 + 必要附加费。', '每月成本 = 持有总成本 ÷ 预计持有月数。'])
}

export function calculateRentVsBuy(v: Values): Result {
  const net = round(v.price + v.maintenance - v.resale)
  const days = v.days * v.uses
  const crossing = v.rate ? round((net - v.fee) / v.rate) : -1
  return compare([option('租赁', v.rate * days + v.fee), option('购买', net)], [
    metric('租买交叉点', crossing >= 0 ? crossing + ' 天' : '—'),
    metric('可退还押金', yuan(v.deposit)),
    metric('累计租用', days + ' 天'),
  ], ['租赁总成本 = 每天租金 × 每次天数 × 次数 + 一次性不可退费用。', '购买净成本 = 买价 + 累计维护费 − 预估转售价。', '全额退还的押金单列，排除在消费成本外。'], {
    trend: curve(Math.max(10, days, Math.ceil(crossing) + 2), '天', ['租赁', '购买'], x => [v.rate * x + v.fee, net], days),
    simulation: crossing >= 0 ? '累计租用超过 ' + crossing + ' 天时，购买的预计净成本更低。' : '当前假设下，两条成本线在正使用天数内没有交叉。',
  })
}

export function calculateWarranty(v: Values): Result {
  const covered = Math.min(v.repair, v.coverage)
  const at = (p: number) => [v.repair * p / 100, v.warranty + (v.repair - covered) * p / 100]
  const [without, withIt] = at(v.probability)
  return compare([option('自行承担维修', without), option('购买延保', withIt)], [
    metric('延保固定支出', yuan(v.warranty)), metric('延保后期望自付维修', yuan(withIt - v.warranty)),
    metric('商品价格 / 延保期限', yuan(v.price) + ' / ' + v.years + ' 年'),
  ], ['未买延保的期望维修费 = 假设故障概率 × 维修费用。', '延保方案期望成本 = 延保价格 + 假设故障概率 × 未覆盖维修费。'], {
    simulation: '故障概率由你设定，结果仅反映该假设和输入费用。',
    trend: curve(100, '故障概率 %', ['自行承担维修', '购买延保'], at, v.probability),
  })
}

export function calculateDiscount(v: Values): Result {
  const at = (extra: number) => {
    const subtotal = round(v.price + extra)
    const reduction = subtotal >= v.threshold ? Math.min(subtotal, v.discount) : 0
    const goods = round(Math.max(0, subtotal - reduction - v.coupon))
    return { total: round(goods + v.delivery), reduction, saved: round(subtotal - goods) }
  }
  const before = at(0)
  const after = at(v.extra)
  const change = round(after.total - before.total)
  const gap = round(v.threshold - v.price)
  return compare([option('按原计划买', before.total), option('凑单后购买', after.total)], [
    metric('凑单后优惠合计', yuan(after.saved)), metric('凑单后满减抵扣', yuan(after.reduction)), metric('净支出变化', (change > 0 ? '+' : '') + yuan(change)),
  ], ['商品小计达到满减门槛才抵扣满减。其他优惠按两单都可用且可叠加计算，商品实付最低为零。', '订单实付 = 商品实付 + 运费。净支出变化 = 凑单后实付 − 原计划实付。'], {
    ...(change > 0 ? { headline: '凑单后反而多花 ' + yuan(change), tone: 'caution' as const } : {}),
    simulation: '当前距离满减门槛还差 ' + yuan(Math.max(0, v.threshold - v.price - v.extra)) + '。',
    trend: curve(Math.max(100, v.extra, gap), '凑单金额 ¥', ['按原计划买', '凑单后购买'], x => [before.total, at(x).total], v.extra, gap > 0 ? [gap - .01, gap] : []),
  })
}

export function calculateTakeout(_: Values, plans: Plan[]): Result {
  const metrics: Metric[] = []
  const options = plans.map((p, i) => {
    const label = title(p, i)
    const discount = p.stack ? num(p, 'reduction') + num(p, 'coupon') : Math.max(num(p, 'reduction'), num(p, 'coupon'))
    const applied = Math.min(num(p, 'price'), discount)
    const fees = num(p, 'delivery') + num(p, 'box') + num(p, 'service') + num(p, 'extra')
    metrics.push(metric(label + '抵扣 / 附加费', yuan(applied) + ' / ' + yuan(fees)))
    return option(label, num(p, 'price') - applied + fees)
  })
  return compare(options, metrics, ['可叠加时加总已满足门槛的优惠。不可叠加时采用金额更高的优惠。', '实付 = 抵扣后的商品金额 + 配送费 + 包装费 + 服务费 + 其他费用。'])
}

export function calculateBuffet(v: Values): Result {
  const buffet = round((v.price + v.extra) * v.people)
  const normal = round((v.normal + v.drinks) * v.people)
  return compare([option('自助餐', buffet), option('普通点餐', normal)], [
    metric('自助餐每人', per(buffet, v.people)), metric('普通点餐每人', per(normal, v.people)), metric('一起用餐', v.people + ' 人'),
  ], ['两边分别用每人餐费和附加费的合计乘以人数。', '点餐预算以平时的食量和菜品偏好估算。'])
}

export function calculateInstallment(v: Values, plans: Plan[]): Result {
  const metrics: Metric[] = []
  const options = [option('一次性付款', v.price), ...plans.map((p, i) => {
    const label = title(p, i)
    const cost = round(num(p, 'down') + num(p, 'terms') * num(p, 'payment') + num(p, 'fee') + num(p, 'extra') + num(p, 'tail'))
    const extra = round(cost - v.price)
    metrics.push(metric(label + '每期支出', yuan(num(p, 'payment'))), metric(label + '额外支出 / 占原价', yuan(extra) + (v.price ? ' / ' + pct(extra / v.price) : '')))
    return { ...option(label, cost), parts: [{ label: '与全款重合', value: Math.min(cost, v.price) }, { label: '额外支出', value: Math.max(extra, 0) }] }
  })]
  return compare(options, metrics, ['分期总付款 = 首付 + 期数 × 每期金额 + 单列手续费 + 其他固定费用 + 期末尾款。', '额外支出占比 =（分期总付款 − 一次性价格）÷ 一次性价格。手续费已计入每期金额时，单列手续费填 0。'])
}

export function calculateHotel(v: Values, plans: Plan[]): Result {
  const metrics: Metric[] = []
  const options = plans.map((p, i) => {
    const label = title(p, i)
    const stay = round(num(p, 'rate') * v.nights + num(p, 'cleaning') + num(p, 'service') + num(p, 'tax') + num(p, 'extra'))
    metrics.push(metric(label + '实际每晚', per(stay, v.nights)), metric(label + '可退押金', yuan(num(p, 'deposit'))))
    return option(label, v.cancel ? num(p, 'cancellation') : stay)
  })
  return compare(options, metrics, ['入住总价 = 每晚房价 × 晚数 + 清洁费 + 服务费 + 税费 + 必付费用。', '取消模式仅比较各方案预计取消费用。可退还押金单列。'], { simulation: v.cancel ? '正在比较取消预订时的支出。' : '正在比较按计划入住的支出。' })
}

export function calculateTickets(v: Values, plans: Plan[]): Result {
  const total = (items: Plan[]) => items.reduce((sum, p) => sum + num(p, 'price'), 0)
  const planned = plans.filter(p => p.planned)
  const unused = plans.filter(p => p.included && !p.planned)
  const uncovered = total(planned.filter(p => !p.included))
  return compare([option('按景点单买', total(planned)), option('使用套票', v.price + v.extra + uncovered)], [
    metric('我的游览计划', planned.length + ' 项'), metric('套票外另购', yuan(uncovered)), metric('未使用项目单卖价', yuan(total(unused))), metric('套票有效期', v.days + ' 天'),
  ], ['单买总价 = 计划游览项的单价合计。', '套票方案总价 = 套票价 + 必要费用 + 计划内未覆盖景点的单价。'], {
    simulation: unused.length ? '套票内未计划游览：' + unused.map(p => p.name + '（' + yuan(num(p, 'price')) + '）').join('、') + '。' : '当前行程覆盖套票内全部项目。',
  })
}

export function calculatePrinting(v: Values): Result {
  const unit = (bw: number, color: number) => bw * (1 - v.color / 100) + color * v.color / 100
  const campus = unit(v.campus, v.campusColor)
  const online = unit(v.online, v.onlineColor)
  const own = unit(v.ink, v.inkColor)
  const at = (pages: number, months: number) => [pages * campus * months, (pages * online + v.delivery) * months, v.printer + (pages * own + v.maintenance) * months]
  const labels = ['校园打印店', '线上打印', '自购打印机']
  const options = at(v.pages, v.months).map((value, index) => option(labels[index], value))
  const need = (baseline: number, monthly: number) => {
    if (baseline <= own || !v.months) return '—'
    const threshold = Math.max(0, (v.printer / v.months + v.maintenance - monthly) / (baseline - own))
    return Math.ceil(round(threshold * 10000) / 10000) + ' 页/月'
  }
  return compare(options, [
    ...at(v.pages, 12).map((value, i) => metric(labels[i] + '首年', yuan(value))),
    ...options.map(o => metric(o.label + '月均', per(o.value, v.months))),
    metric('自购与校园持平', need(campus, 0)), metric('自购与线上持平', need(online, v.delivery)),
  ], ['单月耗材或打印费用按黑白和彩色页数加权。线上配送按每月下单一次估算。', '自购总费用 = 打印机购置价 + 预计持有期间的耗材及维护支出。', '持平页数固定使用期限和色彩比例，按两种方案总费用相等求得。'], {
    trend: curve(Math.max(200, v.pages * 2), '页/月', labels, x => at(x, v.months), v.pages),
  })
}

const calculators = {
  prepaid: calculatePrepaid, subscription: calculateSubscription, mobile: calculateMobilePlan, beauty: calculateBeauty,
  inspection: calculateSecondhand, 'new-used': calculateNewVsUsed, rent: calculateRentVsBuy, warranty: calculateWarranty,
  discount: calculateDiscount, takeout: calculateTakeout, buffet: calculateBuffet, installment: calculateInstallment,
  hotel: calculateHotel, tickets: calculateTickets, printing: calculatePrinting,
}

export function calculate(id: ScenarioId, values: Values, plans: Plan[] = []) {
  return calculators[id](values, plans)
}
