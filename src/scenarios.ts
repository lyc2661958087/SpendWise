import {
  Bike, Building2, Camera, CirclePercent, CreditCard, Dumbbell, HandCoins, Hotel, Laptop,
  MapPinned, PackageCheck, Printer, Scissors, ShieldCheck, Smartphone, Sparkles, Tickets,
  Tv, Utensils, Wallet, type LucideIcon,
} from 'lucide-react'
import type { Draft, Plan, ScenarioId } from './types'
import { sampleMeal } from './meal'

export const groups = [
  { name: '套餐与预付消费', icon: Wallet, theme: 'indigo' },
  { name: '商品购买与二手交易', icon: PackageCheck, theme: 'mint' },
  { name: '优惠与日常消费', icon: Tickets, theme: 'amber' },
  { name: '生活服务与出行', icon: MapPinned, theme: 'rose' },
]

export type Field = { key: string; label: string; value: number; unit: string; slider?: number; min?: number; integer?: boolean }
export type PlanField = Field | { key: string; label: string; value: boolean }
type Scenario = {
  id: ScenarioId
  title: string
  short: string
  description: string
  tags: string
  group: number
  icon: LucideIcon
  fields: Field[]
  checks: string[]
  scan?: boolean
  plans?: { fields: PlanField[]; names: string[]; limit: number; noun: string }
  note?: { key: string; label: string; placeholder: string }
}

const fee = (key: string, label: string, value: number) => ({ key, label, value, unit: '元' })
const count = (key: string, label: string, value: number, unit: string, min = 0) => ({ key, label, value, unit, min, integer: true })
const slider = (field: Field, max: number) => ({ ...field, slider: max })

export const scenarios: Scenario[] = [
  {
    id: 'prepaid', title: '健身与培训套餐', short: '健身与培训套餐', description: '年卡、次卡还是按次付？算清每一次的真实成本。', tags: '健身房 年卡 次卡 月卡 季卡 预付运动',
    group: 0, icon: Dumbbell, scan: true,
    fields: [fee('price', '套餐金额', 1200), fee('single', '按次价格', 80), count('months', '套餐有效期', 5, '个月', 1), count('limit', '包含次数（0 为不限次）', 0, '次'), fee('extra', '其他费用', 0), slider(count('visits', '每月使用次数', 2, '次/月'), 30), slider(count('stop', '预计第几个月停用', 2, '个月'), 12)],
    checks: ['有效期与开始计时日', '退款条件及金额', '停卡或请假规则', '是否允许转让', '额外收费项目'],
  },
  {
    id: 'subscription', title: '会员订阅', short: '会员订阅', description: '月卡、季卡还是年卡？按使用习惯比较订阅费用。', tags: '视频 音乐 学习 AI 软件 自动续费',
    group: 0, icon: Tv, scan: true,
    fields: [fee('month', '月卡价格', 25), fee('quarter', '季卡价格', 60), fee('year', '年卡价格', 180), slider(count('duration', '预计订阅时长', 5, '个月', 1), 36), slider(count('frequency', '每周使用频率', 4, '次/周'), 30)],
    checks: ['自动续费及关闭方式', '退款和到期规则', '优惠价恢复时间'],
  },
  {
    id: 'mobile', title: '手机套餐', short: '手机套餐', description: '把流量、通话和超额费用一起算进月费。', tags: '运营商 电话卡 合约',
    group: 0, icon: Smartphone, scan: true,
    fields: [count('data', '每月实际流量', 30, 'GB'), count('calls', '每月实际通话', 120, '分钟')],
    plans: { names: ['轻享套餐', '畅用套餐'], limit: 4, noun: '套餐', fields: [fee('price', '优惠月费', 39), fee('regular', '恢复后的月费', 49), count('data', '包含流量', 20, 'GB'), count('calls', '包含通话', 100, '分钟'), { ...fee('dataRate', '超出流量单价', 3), unit: '元/GB' }, { ...fee('callRate', '超出通话单价', .1), unit: '元/分钟' }, count('promo', '优惠时间', 6, '个月'), count('contract', '合约时间', 12, '个月')] },
    checks: ['合约期与销户条件', '达量限速及额外扣费', '优惠期结束后的月费'],
  },
  {
    id: 'beauty', title: '美容美发套餐', short: '美容美发', description: '充值赠送看起来很划算？算算实际到店成本。', tags: '理发 护理 染发 充值 预付',
    group: 0, icon: Scissors, scan: true,
    fields: [fee('price', '实付金额', 1000), fee('bonus', '赠送金额', 300), fee('single', '服务单价', 150), count('count', '套餐服务次数（储值填 0）', 0, '次'), count('months', '有效期', 6, '个月', 1), slider(count('visits', '有效期内预计使用', 5, '次'), 20)],
    checks: ['赠送金额退款规则', '指定服务的补收费', '服务人员限制', '未使用余额处理'],
    note: { key: 'restrictions', label: '服务项目限制', placeholder: '例如仅限基础护理，每次到店需预约' },
  },
  {
    id: 'inspection', title: '二手商品验货', short: '二手商品验货', description: '现场照着清单逐项检查，记录问题和真实入手价。', tags: '手机 笔记本 平板 自行车 相机 小家电 验机 闲置',
    group: 1, icon: PackageCheck, scan: true,
    fields: [fee('price', '二手交易价格', 1800), fee('reference', '同类商品参考价', 2600), fee('repair', '预计维修费用', 250), fee('extra', '其他交易费用', 30)],
    checks: ['保留交易凭证和商品描述', '确认卖方承诺与退换条件', '核对序列信息和账号绑定'],
    note: { key: 'model', label: '商品型号 / 描述', placeholder: '例如 iPhone 13 / 128GB' },
  },
  {
    id: 'new-used', title: '买新还是买二手', short: '买新还是买二手', description: '把维修、维护和使用时间算进去，再做决定。', tags: '二手 新品 持有成本',
    group: 1, icon: Laptop,
    fields: [fee('price', '新品价格', 3200), fee('used', '二手价格', 2100), fee('newExtra', '新品附加费用', 0), fee('extra', '二手附加费用', 60), fee('newMaintenance', '新品累计维护', 100), fee('maintenance', '二手累计维护', 180), fee('repair', '预计二手维修', 350), slider(count('months', '预计持有时间', 24, '个月', 1), 60)],
    checks: ['新旧商品配置与配件可比', '二手成色与维修记录', '质保差异'],
  },
  {
    id: 'rent', title: '租赁还是购买', short: '租赁还是购买', description: '只用几次的装备，租着用还是直接买？', tags: '相机 露营 投影仪 租买 押金',
    group: 1, icon: Building2,
    fields: [fee('price', '购买价格', 200), { ...fee('rate', '每天租金', 30), unit: '元/天' }, slider(count('days', '每次使用天数', 5, '天', 1), 30), count('uses', '使用次数', 1, '次', 1), fee('maintenance', '累计维护成本', 0), fee('resale', '预计转售收入', 0), fee('fee', '累计不可退费用', 0), fee('deposit', '可退还押金', 100)],
    checks: ['押金退回时间', '损坏、超期及运费规则', '预估转售价依据'],
  },
  {
    id: 'warranty', title: '延长保修服务', short: '延长保修', description: '按你的故障概率假设，看看为延保多花多少。', tags: '保险 质保 家电 故障率',
    group: 1, icon: ShieldCheck,
    fields: [fee('price', '商品价格', 3000), fee('warranty', '延保价格', 199), count('years', '延保期限', 2, '年', 1), fee('repair', '一次可能的维修费', 900), fee('coverage', '保修最多覆盖金额', 700), slider(count('probability', '假设期内故障概率', 25, '%'), 100)],
    checks: ['保修范围与免责条款', '可维修次数', '免赔金额和送修费用'],
  },
  {
    id: 'discount', title: '电商满减凑单', short: '电商满减凑单', description: '加购是省钱还是多花钱？比较结账后的实际支出。', tags: '购物车 优惠券 淘宝 京东 满多少减多少',
    group: 2, icon: CirclePercent, scan: true,
    fields: [fee('price', '原计划商品金额', 160), fee('threshold', '满减门槛', 200), fee('discount', '满减金额', 30), slider(fee('extra', '为凑单额外加购', 40), 200), fee('delivery', '两单相同运费', 0), fee('coupon', '两单均可叠加的其他优惠', 0)],
    checks: ['凑单品是否真的需要', '商品与优惠适用范围', '退款时优惠是否重算'],
  },
  {
    id: 'takeout', title: '外卖优惠券', short: '外卖优惠券', description: '配送、包装和优惠都列清，比较哪单实付更低。', tags: '餐饮 外卖 红包 叠加 配送费',
    group: 2, icon: Utensils, fields: [],
    plans: { names: ['店铺 A', '店铺 B'], limit: 3, noun: '方案', fields: [fee('price', '商品金额', 40), fee('reduction', '已满足门槛的满减', 8), fee('coupon', '可用优惠券', 10), fee('delivery', '配送费', 3), fee('box', '包装费', 2), fee('service', '服务费', 1), fee('extra', '其他费用', 0), { key: 'stack', label: '满减与优惠券可叠加', value: false }] },
    checks: ['优惠券适用商品与门槛', '配送距离与起送价'],
  },
  {
    id: 'buffet', title: '自助餐性价比', short: '自助餐性价比', description: '按平时的食量和偏好，比较自助与普通点餐。', tags: '餐厅 菜单 自助 点餐 多人',
    group: 2, icon: Utensils, scan: true,
    fields: [fee('price', '自助餐人均价格', 159), fee('extra', '自助餐人均附加费', 10), fee('normal', '普通点餐人均预算', 120), fee('drinks', '点餐人均饮料等费用', 0), slider(count('people', '用餐人数', 1, '人', 1), 16)],
    checks: ['饮品、服务费和限时费用', '午餐与晚餐价格', '同行者的菜品偏好'],
    note: { key: 'preferences', label: '平常份量和偏好', placeholder: '例如一份主食、一份荤菜和一杯茶' },
  },
  {
    id: 'installment', title: '分期付款', short: '分期付款', description: '把首付、每期金额和尾款加起来，算清分期代价。', tags: '贷款 月供 手续费 一次性 全款',
    group: 2, icon: CreditCard, scan: true,
    fields: [fee('price', '一次性付款价格', 3000)],
    plans: { names: ['10 期分期'], limit: 4, noun: '分期方案', fields: [fee('down', '首付金额', 500), count('terms', '分期期数', 10, '期', 1), fee('payment', '每期金额', 280), fee('fee', '总手续费（未含在每期中）', 0), fee('extra', '其他固定费用', 0), fee('tail', '期末尾款', 0)] },
    checks: ['手续费是否已包含在每期内', '尾款与最后一期是否重合', '提前结清的费用'],
  },
  {
    id: 'hotel', title: '酒店与民宿预订', short: '酒店与民宿', description: '房费之外还有哪些支出？比较入住和取消的总价。', tags: '住宿 酒店 民宿 清洁费 服务费 押金',
    group: 3, icon: Hotel, scan: true,
    fields: [slider(count('nights', '入住晚数', 2, '晚', 1), 14), count('cancel', '模拟取消订单', 0, '')],
    plans: { names: ['酒店 A', '民宿 B'], limit: 2, noun: '预订方案', fields: [fee('rate', '每晚房价', 269), fee('cleaning', '清洁费', 50), fee('service', '服务费', 10), fee('tax', '税费', 13.8), fee('extra', '其他必付费用', 5), fee('deposit', '可退还押金', 300), fee('cancellation', '设定情景下的取消费', 100)] },
    checks: ['免费取消截止时间', '入住要求与押金退回', '房价是否含税和服务费'],
    note: { key: 'cancellation', label: '取消规则', placeholder: '记下取消时间窗口与各方案扣费方式' },
  },
  {
    id: 'tickets', title: '景点套票', short: '景点套票', description: '只算行程中会去的景点，看看套票能省多少。', tags: '旅游 门票 联票 行程',
    group: 3, icon: MapPinned, scan: true,
    fields: [fee('price', '套票价格', 110), fee('extra', '套票必要附加费', 10), count('days', '套票有效期', 2, '天', 1)],
    plans: { names: ['博物馆', '观景台', '植物园'], limit: 20, noun: '景点', fields: [fee('price', '单项门票价格', 70), { key: 'included', label: '套票包含', value: true }, { key: 'planned', label: '计划游览', value: true }] },
    checks: ['景点预约和入场时段', '套票有效期覆盖行程', '需另付交通或项目费用'],
  },
  {
    id: 'printing', title: '校园打印与复印', short: '校园打印', description: '打印店、线上打印，还是自己买打印机？', tags: '学生 论文 彩色 黑白 复印',
    group: 3, icon: Printer,
    fields: [slider(count('pages', '每月打印量', 100, '页'), 1000), slider(count('color', '彩色页占比', 10, '%'), 100), count('months', '预计使用时间', 12, '个月', 1), fee('printer', '打印机价格', 120), { ...fee('campus', '校园黑白单价', .2), unit: '元/页' }, { ...fee('campusColor', '校园彩色单价', 1), unit: '元/页' }, { ...fee('online', '线上黑白单价', .1), unit: '元/页' }, { ...fee('onlineColor', '线上彩色单价', .6), unit: '元/页' }, { ...fee('ink', '自购黑白耗材', .05), unit: '元/页' }, { ...fee('inkColor', '自购彩色耗材', .3), unit: '元/页' }, fee('delivery', '每月线上配送费', 6), fee('maintenance', '每月维护费', 2)],
    checks: ['单面、双面计费口径', '耗材与纸张是否已计入', '装订费及配送时效'],
  },
]

const alternatives: Partial<Record<ScenarioId, Plan[]>> = {
  mobile: [{ price: 59, regular: 69, data: 50, calls: 200, promo: 12 }],
  takeout: [{ price: 45, delivery: 0, coupon: 6, reduction: 12, box: 1, stack: true }],
  hotel: [{ rate: 239, cleaning: 95, service: 18, tax: 15, deposit: 200, cancellation: 160 }],
  tickets: [{ price: 55, included: false }, { price: 40, planned: false }],
}

export const getScenario = (id: string) => scenarios.find(s => s.id === id)

export function newPlan(scenario: Scenario, index: number, name: string): Plan {
  const fields = scenario.plans!.fields
  return { ...Object.fromEntries(fields.map(f => [f.key, f.value])), ...alternatives[scenario.id]?.[index - 1], name }
}

export function sample(scenario: Scenario): Draft {
  return {
    id: scenario.id, values: Object.fromEntries(scenario.fields.map(f => [f.key, f.value])),
    plans: scenario.plans?.names.map((name, i) => newPlan(scenario, i, name)) ?? [],
    checks: [], kind: 'phone', inspection: {},
    notes: scenario.id === 'inspection' ? { model: 'iPhone 13 / 128GB' } : {},
    ...(scenario.id === 'buffet' ? { meal: sampleMeal() } : {}),
  }
}

export const popular: ScenarioId[] = ['buffet', 'prepaid', 'inspection', 'discount', 'subscription', 'installment']
export const prepaidPolicies = [
  { key: 'refund', label: '是否允许退款' },
  { key: 'pause', label: '是否允许暂停' },
  { key: 'transfer', label: '是否允许转让' },
]
export const demos = [
  { id: 'prepaid', label: '健身卡海报', image: 'gym-plan.png', icon: Dumbbell },
  { id: 'inspection', label: '二手商品截图', image: 'secondhand-product.png', icon: Camera },
  { id: 'discount', label: '满减优惠截图', image: 'shopping-discount.png', icon: HandCoins },
  { id: 'installment', label: '分期报价截图', image: 'installment-plan.png', icon: CreditCard },
] as const

export const inspectionKinds = [
  { id: 'phone', label: '手机', icon: Smartphone, tasks: [
    ['屏幕显示', '用纯色画面检查亮点、坏点、烧屏和色偏。'], ['触控功能', '用手指在全屏连续画线，检查边缘和多点触控。'],
    ['前后摄像头', '逐个镜头拍照、录像，确认对焦与画面。'], ['麦克风与扬声器', '录制并回放一段语音，检查通话音量。'],
    ['充电接口', '用自己的线充电，轻触插头检查接触。'], ['电池健康', '查看系统电池信息，并留意试用期间掉电。'],
    ['网络连接', '测试 Wi-Fi、蓝牙、移动数据与通话。'], ['外观损伤', '检查边框、背板、镜头和机身缝隙。'],
    ['账号和设备锁', '请卖家退出账号并确认设备可重新激活。'], ['序列信息', '核对系统型号、容量和序列信息与描述一致。'],
  ] },
  { id: 'laptop', label: '笔记本', icon: Laptop, tasks: [
    ['外壳与转轴', '开合屏幕，观察机身裂纹和松动。'], ['屏幕与摄像头', '检查坏点并测试视频预览。'], ['键盘与触控板', '逐键测试并检查触控手势。'],
    ['接口与无线网络', '接入充电、USB 和 Wi-Fi 进行测试。'], ['电池与散热', '查看电池循环与实际续航表现，留意异响。'], ['硬件与账号', '核对内存、硬盘与序列号，确认设备可重置。'],
  ] },
  { id: 'tablet', label: '平板', icon: Sparkles, tasks: [
    ['外观与弯曲', '把平板放平，查看机身、边框和屏幕接缝。'], ['屏幕与触控', '检查全屏触控与纯色画面。'], ['手写笔与配件', '试写并验证压感，核对配件。'],
    ['充电与续航', '检查接口，查看系统电池信息。'], ['网络与音视频', '连接网络，测试相机和扬声器。'], ['设备锁与型号', '核对型号容量并请卖家退出原账号。'],
  ] },
  { id: 'bike', label: '自行车', icon: Bike, tasks: [
    ['车架与前叉', '检查裂纹、明显变形和锈蚀。'], ['刹车', '推车测试前后刹车的响应。'], ['轮胎与轮组', '检查胎纹，转动观察轮圈摆动。'],
    ['链条和变速', '低速试骑，逐档检查稳定性。'], ['方向与轴承', '检查龙头、脚踏及摇晃间隙。'], ['车架号与凭证', '核对车辆身份和配套凭证。'],
  ] },
  { id: 'camera', label: '相机', icon: Camera, tasks: [
    ['机身与卡口', '检查卡口、拨轮和按键。'], ['镜头与传感器', '查看镜片划痕与霉斑，用样张检查明显污点。'], ['对焦与快门', '试拍静物和连续照片，查看对焦。'],
    ['屏幕与取景器', '检查显示、翻转和触控。'], ['电池与存储', '检查充电并读写存储卡。'], ['型号、序列号和配件', '核对机身编号与附件清单。'],
  ] },
  { id: 'appliance', label: '小家电', icon: PackageCheck, tasks: [
    ['外壳及铭牌', '查看外壳破损和额定功率，核对型号。'], ['电源线与插头', '查看是否有破皮、熔损或改接。'], ['附件完整性', '核对可拆洗部件与附件。'],
    ['常用模式', '请卖家演示启动、停止和各档位。'], ['运行表现', '留意异常噪声、异味和温度。'], ['购买凭证与保修', '核对原始凭证和随附保修条件。'],
  ] },
]

export const productKind = (id: string) => inspectionKinds.find(kind => kind.id === id)!
