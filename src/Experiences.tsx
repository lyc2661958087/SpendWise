import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowLeftRight, CalendarDays, Check, CircleAlert, CreditCard, FileText, MapPin, Minus, Plus, ReceiptText, ShoppingBag, Sparkles, Ticket, Utensils } from 'lucide-react'
import { Art, sceneArt } from './Art'
import { round, yuan } from './calculations'
import { CostBars, TrendChart } from './Charts'
import { mealTotal } from './meal'
import type { Draft, Meal, MealItem, Plan, Result } from './types'

export function Stepper({ label, value, change, min = 0, step = 1 }: { label: string; value: number; change: (value: number) => void; min?: number; step?: number }) {
  return <div className="stepper">
    <button type="button" aria-label={'减少' + label} disabled={value <= min} onClick={() => change(Math.max(min, round(value - step)))}><Minus size={16} /></button>
    <output key={value} aria-label={label}>{value}</output>
    <button type="button" aria-label={'增加' + label} onClick={() => change(round(value + step))}><Plus size={16} /></button>
  </div>
}

export function SpendReceipt({ result, draft, live = true }: { result: Result; draft: Draft; live?: boolean }) {
  const [lowest, next] = [...result.options].sort((a, b) => a.value - b.value)
  const amount = draft.id === 'prepaid' ? result.metrics[0].value : yuan(Math.abs((next?.value ?? 0) - lowest.value))
  const label = draft.id === 'prepaid' ? '预付实际单次' : draft.id === 'discount' || draft.id === 'buffet' ? '两种方案差价' : next ? '前两名方案差价' : '预计费用'
  const total = next || draft.id === 'prepaid' ? amount : yuan(lowest.value)
  return <section className={'spend-receipt ' + result.tone} id={live ? 'calculation-result' : undefined} aria-live={live ? 'polite' : undefined}>
    <div className="receipt-top"><ReceiptText size={18} /> {live ? '实时结算' : '本次结算'}</div>
    <div className="receipt-amount"><span>{label}</span><strong className="money-pop" key={total}>{total}</strong></div>
    <div className="receipt-lines">{result.options.map((option, index) => <div key={index} className={option === lowest ? 'best-option' : ''}><span>{option.label}</span><b>{yuan(option.value)}</b></div>)}</div>
    <div className="receipt-verdict"><h2>{result.headline}</h2><p>{result.detail}</p></div>
    {result.metrics.length > 0 && <dl className="receipt-metrics">{result.metrics.map((metric, index) => <div key={index}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>}
  </section>
}

export function MenuBoard({ meal, setMeal }: { meal: Meal; setMeal: (change: (previous: Meal) => Meal) => void }) {
  const [category, setCategory] = useState('全部菜品')
  const [adding, setAdding] = useState(false)
  const selected = meal.items.filter(item => item.quantity > 0)
  const items = meal.items.filter(item => category === '全部菜品' || item.category === category)
  const editItem = (id: string, change: Partial<MealItem>) => setMeal(previous => ({ ...previous, items: previous.items.map(item => item.id === id ? { ...item, ...change } : item) }))
  function addDish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    if (!name) return
    const price = round(Number(data.get('price')))
    setMeal(previous => ({ ...previous, items: [...previous.items, { id: 'custom-' + previous.items.length, name, price, quantity: 1, category: '自定义', art: 'rice' }] }))
    setCategory('自定义')
    setAdding(false)
  }
  return <section className="activity-panel menu-board">
    <div className="activity-head"><div><h2><Utensils size={21} /> 搭一桌想吃的</h2><p>按平时的食量选。参考单价可以改成你常去的餐厅价格。</p></div></div>
    {meal.mode === 'manual' ? <div className="manual-meal"><Art name="sushi" /><h3>使用你填写的点餐预算</h3><button type="button" className="button secondary" onClick={() => setMeal(previous => ({ ...previous, mode: 'menu' }))}>切换为菜品估算</button></div> : <>
      <div className="filters meal-filters" aria-label="菜品分类">{['全部菜品', '海鲜', '肉类', '主食', '甜品', '饮料', ...(meal.items.some(item => item.category === '自定义') ? ['自定义'] : [])].map(name => <button key={name} className={category === name ? 'selected' : ''} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}</div>
      <div className="food-grid">{items.map(item => <article className={'food-card' + (item.quantity ? ' has-food' : '')} key={item.id}>
        <div className={'food-picture food-' + item.art}><Art name={item.art} /></div>
        <div className="food-copy"><h3>{item.name}</h3><label className="food-price"><span>¥</span><input type="number" aria-label={item.name + '参考单价'} min="0" step=".01" value={item.price} onChange={event => editItem(item.id, { price: Math.max(0, round(Number(event.target.value))) })} /><small>/ 份</small></label>
          <Stepper label={item.name + '份数'} value={item.quantity} change={quantity => editItem(item.id, { quantity })} />
        </div>
      </article>)}</div>
      {adding ? <form className="custom-dish" onSubmit={addDish}>
        <label className="field"><span>菜品名称</span><input name="name" maxLength={28} placeholder="如玉子烧" required /></label>
        <label className="field"><span>每份价格（元）</span><input name="price" type="number" min="0" step=".01" required /></label>
        <button className="button primary small">加入本桌</button><button className="button secondary small" type="button" onClick={() => setAdding(false)}>取消</button>
      </form> : <button className="button secondary small add-dish" onClick={() => setAdding(true)}><Plus size={16} /> 添加自定义菜品</button>}
      <div className="meal-total"><div><span>本桌菜品 <b>{selected.reduce((total, item) => total + item.quantity, 0)} 份</b></span><small>{selected.map(item => item.name + ' ×' + item.quantity).join('、') || '还没选菜'}</small></div><strong key={mealTotal(meal.items)} className="money-pop">{yuan(mealTotal(meal.items))}</strong></div>
    </>}
  </section>
}

export function PunchBoard({ draft, result, setValue }: { draft: Draft; result: Result; setValue: (key: string, value: number) => void }) {
  const v = draft.values
  const reached = v.single > 0 ? parseInt(result.metrics[1].value, 10) : null
  const estimated = parseInt(result.metrics[3].value, 10)
  const gap = reached === null ? null : Math.max(0, reached - estimated)
  return <section className="activity-panel punch-board">
    <div className="punch-header"><div><h2><CalendarDays size={21}/> 这个月打几次卡？</h2><p>点亮一个打卡格，看看整个有效期会去多少次。</p></div><Art name="dumbbell" /></div>
    <div className="punch-count"><span>每月计划 <b>{v.visits}</b> 次</span><Stepper label="每月打卡次数" value={v.visits} change={value => setValue('visits', value)} /></div>
    <div className="punch-grid" aria-label="月度打卡进度">{Array.from({ length: 30 }, (_, i) => <button key={i} type="button" aria-label={'打卡 ' + (i + 1) + ' 次'} aria-pressed={v.visits >= i + 1} className={v.visits >= i + 1 ? 'punched' : ''} onClick={() => setValue('visits', v.visits === i + 1 ? i : i + 1)}>{v.visits >= i + 1 ? <Check size={16}/> : i + 1}</button>)}</div>
    <div className="punch-total"><strong>预计使用 {estimated} 次</strong><span>{gap === null ? '填写按次价格后可比较' : gap > 0 ? '距离持平还差 ' + gap + ' 次' : '已达到持平次数'}</span></div>
    {result.trend && <details className="activity-details"><summary>查看使用频率模拟</summary><TrendChart trend={result.trend} /><p>{result.simulation}</p></details>}
  </section>
}

export function CartBoard({ draft, result, setValue }: { draft: Draft; result: Result; setValue: (key: string, value: number) => void }) {
  const v = draft.values
  const subtotal = round(v.price + v.extra)
  const remaining = Math.max(0, round(v.threshold - subtotal))
  const change = round(result.options[1].value - result.options[0].value)
  return <section className="activity-panel cart-board">
    <div className="punch-header"><div><h2><ShoppingBag size={21}/> 我的购物车</h2><p>把为领优惠多买的东西，也放进同一张账单。</p></div><Art name="cart" /></div>
    <div className="cart-line"><span>原计划商品</span><strong>{yuan(v.price)}</strong></div>
    <div className="cart-line"><span>凑单商品</span><div><strong>{yuan(v.extra)}</strong><Stepper label="凑单金额" value={v.extra} step={10} change={value => setValue('extra', value)} /></div></div>
    <div className={'offer-ticket' + (remaining === 0 ? ' unlocked' : '')}>
      <Ticket size={24}/><div><strong>满 {v.threshold} 减 {v.discount}</strong><span>{remaining ? '还差 ' + yuan(remaining) : '本单已达到优惠门槛'}</span></div>
      {remaining > 0 && <button className="button secondary small" onClick={() => setValue('extra', round(v.extra + remaining))}>模拟凑到门槛</button>}
      <progress max={Math.max(1, v.threshold)} value={Math.min(subtotal, Math.max(1, v.threshold))} aria-label="满减门槛进度" />
    </div>
    <div className="cart-foot"><span>商品小计 <b>{yuan(subtotal)}</b></span><strong>实际满减抵扣 {result.metrics[1].value}</strong></div>
    <p className="cart-note" key={change}>{change > 0 ? '拿到优惠后，仍比原计划多花 ' + yuan(change) + '。' : change < 0 ? '这次调整比原计划少花 ' + yuan(-change) + '。' : '这次调整前后支出相同。'}</p>
    {result.trend && <details className="activity-details"><summary>查看凑单金额模拟</summary><TrendChart trend={result.trend} /></details>}
  </section>
}

type ActivityProps = { draft: Draft; result: Result; setValue: (key: string, value: number) => void; changePlan: (index: number, key: string, value: Plan[string]) => void }

export function ScenarioActivity({ draft, result, setValue, changePlan }: ActivityProps) {
  const { id, values: v, plans } = draft
  const [selected, setSelected] = useState(0)
  const planIndex = Math.min(selected, Math.max(0, plans.length - 1))
  const plan = plans[planIndex]
  const selector = plans.length > 1 && <div className="filters plan-selector">{plans.map((p, i) => <button key={i} className={planIndex === i ? 'selected' : ''} aria-pressed={planIndex === i} onClick={() => setSelected(i)}>{String(p.name)}</button>)}</div>
  let content
  let heading
  switch (id) {
    case 'subscription':
      heading = '选一张适合你的会员卡'
      content = <><div className="pass-grid">{[1, 3, 12].map((months, i) => <button key={months} className={'member-pass pass-' + i} aria-pressed={v.duration === months} onClick={() => setValue('duration', months)}><CreditCard size={21}/><span>{result.options[i].label}</span><strong>{yuan([v.month, v.quarter, v.year][i])}</strong><small>模拟订阅 {months} 个月</small></button>)}</div><div className="punch-count"><span>每周用 <b>{v.frequency}</b> 次</span><Stepper label="每周使用频率" value={v.frequency} change={value => setValue('frequency', value)} /></div></>
      break
    case 'mobile':
      heading = '看看流量够不够用'
      content = <>{selector}<div className="sim-module"><Art name="phone"/><div><h3>{String(plan.name)}</h3><p>每月使用 {v.data} GB / 套餐包含 {Number(plan.data)} GB</p><progress max={Math.max(1, v.data, Number(plan.data))} value={Math.min(v.data, Number(plan.data))} aria-label="套餐覆盖流量"/><small>{v.data > Number(plan.data) ? '预计超出 ' + (v.data - Number(plan.data)) + ' GB' : '当前流量在套餐范围内'}</small></div></div><div className="punch-count"><span>每月用量 <b>{v.data} GB</b></span><Stepper label="实际流量" value={v.data} change={value => setValue('data', value)} /></div></>
      break
    case 'beauty':
      heading = '护理卡还会用几次？'
      content = <><div className="sim-module"><Art name="bottles"/><div><p>充值到账（实付 + 赠送）</p><strong>{yuan(v.price + v.bonus)}</strong><small>赠送 {yuan(v.bonus)}</small></div></div><div className="punch-count"><span>预计到店 <b>{v.visits}</b> 次</span><Stepper label="护理次数" value={v.visits} change={value => setValue('visits', value)} /></div><p className="activity-context">{result.simulation}</p></>
      break
    case 'new-used':
      heading = '同一件东西，两种买法'
      content = <><div className="versus-grid">{result.options.map((option, i) => <div className={'versus-item ' + (i ? 'used' : 'new')} key={i}><Art name="laptop"/><span>{i ? '二手买价' : '新品买价'} · {yuan(i ? v.used : v.price)}</span><b>{option.label}总成本</b><strong>{yuan(option.value)}</strong></div>)}<ArrowLeftRight className="versus-icon" size={21}/></div><div className="punch-count"><span>预计用 <b>{v.months}</b> 个月</span><Stepper label="持有月数" value={v.months} min={1} step={3} change={value => setValue('months', value)} /></div></>
      break
    case 'rent':
      heading = '租几天会和买一样贵？'
      content = <><div className="punch-count"><span>每次用 <b>{v.days}</b> 天 · 共 {v.uses} 次</span><Stepper label="每次租用天数" value={v.days} min={1} change={value => setValue('days', value)} /></div>{result.trend && <TrendChart trend={result.trend} />}<p className="activity-context">{result.simulation}</p></>
      break
    case 'warranty':
      heading = '试试三种维修情景'
      content = <><div className="sim-module"><Art name="shield"/><div><p>单次维修最多覆盖</p><strong>{yuan(Math.min(v.repair, v.coverage))}</strong><small>假设期内故障概率 {v.probability}%</small></div></div><div className="filters">{[10, 25, 50].map(probability => <button key={probability} className={v.probability === probability ? 'selected' : ''} aria-pressed={v.probability === probability} onClick={() => setValue('probability', probability)}>假设 {probability}%</button>)}</div><p className="activity-context">{result.simulation}</p>{result.trend && <details className="activity-details"><summary>查看故障概率模拟</summary><TrendChart trend={result.trend}/></details>}</>
      break
    case 'takeout':
      heading = '把外卖账单摊开比一比'
      content = <div className="mini-receipts">{plans.map((p, i) => <article className="mini-receipt" key={i}><ShoppingBag size={21}/><h3>{String(p.name)}</h3><span>商品金额 <b>{yuan(Number(p.price))}</b></span><span>配送 + 包装 <b>{yuan(Number(p.delivery) + Number(p.box))}</b></span><button className={p.stack ? 'toggle-chip selected' : 'toggle-chip'} aria-pressed={Boolean(p.stack)} onClick={() => changePlan(i, 'stack', !p.stack)}>{p.stack ? '已叠加优惠' : '切换为可叠加'}</button><strong>{yuan(result.options[i].value)}</strong></article>)}</div>
      break
    case 'installment':
      heading = '这笔钱会在什么时候付？'
      content = <>{selector}<div className="payment-timeline">
        <div><span>下单时</span><strong>{yuan(Number(plan.down))}</strong><small>首付</small></div>
        <div><span>第 1–{plan.terms} 期</span><strong>{yuan(Number(plan.payment))}</strong><small>每期</small></div>
        <div><span>期末</span><strong>{yuan(Number(plan.tail))}</strong><small>尾款</small></div>
      </div><div className="cart-foot"><span>{plan.terms} 期 · 固定费用 {yuan(Number(plan.fee) + Number(plan.extra))}</span><strong>{yuan(result.options[planIndex + 1].value)}</strong></div>
      <details className="activity-details"><summary>查看分期费用构成</summary><CostBars options={result.options}/></details></>
      break
    case 'hotel':
      heading = '今晚住哪一家？'
      content = <><div className="versus-grid">{plans.map((p, i) => <div className={'versus-item ' + (i ? 'used' : 'new')} key={i}><Art name="hotel"/><b>{String(p.name)}</b><span>{v.cancel ? '取消费用' : v.nights + ' 晚入住总价'}</span><strong>{yuan(result.options[i].value)}</strong></div>)}</div><div className="punch-count"><span>入住 <b>{v.nights}</b> 晚</span><Stepper label="住宿晚数" value={v.nights} min={1} change={value => setValue('nights', value)} /></div><button className="button secondary small" aria-pressed={Boolean(v.cancel)} onClick={() => setValue('cancel', v.cancel ? 0 : 1)}>{v.cancel ? '返回入住比较' : '模拟取消预订'}</button></>
      break
    case 'tickets':
      heading = '勾出这次要去的景点'
      content = <><div className="route-list">{plans.map((p, i) => <label className={p.planned ? 'selected' : ''} key={i}><MapPin size={19}/><span><b>{String(p.name)}</b><small>{p.included ? '套票已包含' : '套票外另购'} · {yuan(Number(p.price))}</small></span><input type="checkbox" aria-label={'游览 ' + p.name} checked={Boolean(p.planned)} onChange={e => changePlan(i, 'planned', e.target.checked)} /></label>)}</div><p className="activity-context">{result.simulation}</p></>
      break
    case 'printing':
      heading = '这叠纸每月要印多少？'
      content = <><div className="sim-module"><Art name="printer"/><div><p>每月打印</p><strong>{v.pages} 页</strong><small>彩色页占比 {v.color}%</small></div></div><div className="punch-count"><span>页数模拟</span><Stepper label="每月打印页数" value={v.pages} step={25} change={value => setValue('pages', value)} /></div>{result.trend && <TrendChart trend={result.trend} />}</>
      break
    default:
      return null
  }
  return <section className={'activity-panel scenario-activity activity-' + id}><div className="punch-header"><div><h2><Sparkles size={19}/>{heading}</h2></div><Art name={sceneArt[id]} /></div>{content}</section>
}

export function MobileResult({ draft, result, onReport }: { draft: Draft; result: Result; onReport: () => void }) {
  const checked = Object.entries(draft.inspection).filter(([key, row]) => key.startsWith(draft.kind + ':') && row.status !== 'todo').length
  const inspection = draft.id === 'inspection'
  return <div className="mobile-result">
    <button onClick={() => document.getElementById(inspection ? 'inspection-result' : 'calculation-result')?.scrollIntoView({ block: 'center' })}>
      {inspection ? <CircleAlert size={18} /> : <ArrowDown size={18} />}
      <span>{inspection ? '已检查 ' + checked + ' 项' : '自助餐 / 普通点餐'}<strong>{inspection ? '查看验货结果' : result.options.map(option => yuan(option.value)).join(' / ')}</strong></span>
    </button>
    <button className="button primary small" onClick={onReport}><FileText size={16}/> 报告</button>
  </div>
}
