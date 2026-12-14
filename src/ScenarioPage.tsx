import { useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Circle, ClipboardCheck, FileText, FlaskConical, ImagePlus, ListChecks, Plus, ScanLine, Settings2, Trash2 } from 'lucide-react'
import { Art, sceneArt, type ArtName } from './Art'
import { TrendChart } from './Charts'
import { CartBoard, MenuBoard, MobileResult, PunchBoard, ScenarioActivity, SpendReceipt } from './Experiences'
import { calculateDraft, sampleMeal } from './meal'
import { yuan } from './calculations'
import { evidencePhoto } from './image'
import { getScenario, groups, inspectionKinds, newPlan, prepaidPolicies, productKind, sample, type Field } from './scenarios'
import type { Draft, InspectionEntry, Plan } from './types'

export function normalizeInput(field: Field, value: number) {
  const numeric = field.integer ? Math.round(value) : value
  const lower = Math.max(field.min ?? 0, numeric)
  return field.unit === '%' ? Math.min(100, lower) : lower
}

function NumberField({ field, value, set }: { field: Field; value: number; set: (n: number) => void }) {
  const [raw, setRaw] = useState<string | null>(null)
  const min = field.min ?? 0
  const max = Math.max(field.slider ?? 0, value)
  return <div className={field.slider ? 'field slider-field' : 'field'}>
    <label><span>{field.label}</span><span className="number-shell">
      <input type="number" min={min} max={field.unit === '%' ? 100 : undefined} step={field.integer ? 1 : .01} value={raw ?? value} onChange={event => {
        setRaw(event.target.value)
        if (event.target.value !== '') set(normalizeInput(field, Number(event.target.value)))
      }} onBlur={() => setRaw(null)} />
      <span>{field.unit}</span>
    </span></label>
    {field.slider && <><input type="range" aria-label={'调整' + field.label} min={min} max={max} step={field.integer ? 1 : .1} value={value} onChange={e => set(+e.target.value)} style={{ '--fill': (value - min) / (max - min) * 100 + '%' } as CSSProperties} /><div className="range-labels"><span>{min} {field.unit}</span><span>{max} {field.unit}</span></div></>}
  </div>
}

const blankEntry: InspectionEntry = { status: 'todo', note: '' }
const statusLabels = { ok: '正常', issue: '存在问题', todo: '未检查' } as const
const statuses = Object.keys(statusLabels) as InspectionEntry['status'][]

export function inspectionRows(draft: Draft) {
  return productKind(draft.kind).tasks.map(([label, description], index) => ({
    label, description, key: draft.kind + ':' + index,
    item: draft.inspection[draft.kind + ':' + index] ?? blankEntry,
  }))
}

export function InspectionChecklist({ draft, update }: { draft: Draft; update: Dispatch<SetStateAction<Draft>> }) {
  const [task, setTask] = useState(0)
  const [photoError, setPhotoError] = useState('')
  const rows = inspectionRows(draft)
  const row = rows[task]
  const done = rows.filter(row => row.item.status !== 'todo').length
  const setEntry = (key: string, patch: Partial<InspectionEntry>) => update(previous => ({
    ...previous, inspection: { ...previous.inspection, [key]: { ...(previous.inspection[key] ?? blankEntry), ...patch } },
  }))
  async function addPhoto(file: File, key: string) {
    setPhotoError('')
    try {
      setEntry(key, { photo: await evidencePhoto(file) })
    } catch {
      setPhotoError('无法读取这张照片，请换一张图片。')
    }
  }
  return <section className="activity-panel inspection">
    <div className="product-showcase">
      <div><h2><ClipboardCheck size={20} /> 现场验货任务</h2><strong>{draft.notes.model || '二手' + productKind(draft.kind).label}</strong><p>把当面检查过的情况逐项记下来。</p></div><Art name={draft.kind as ArtName} />
    </div>
    <div className="product-picker">{inspectionKinds.map(kind => <button key={kind.id} className={draft.kind === kind.id ? 'selected' : ''} aria-pressed={draft.kind === kind.id} onClick={() => { setTask(0); setPhotoError(''); update(previous => ({ ...previous, kind: kind.id })) }}><kind.icon size={16} />{kind.label}</button>)}</div>
    <div className="progress-label"><span>验货进度</span><strong>{done} / {rows.length} 项</strong></div>
    <progress max={rows.length} value={done} aria-label="验货进度" />
    <div className="task-strip" aria-label="选择验货任务">{rows.map((item, i) => <button title={item.label} aria-label={item.label} aria-current={i === task ? 'step' : undefined} className={'task-dot ' + item.item.status + (i === task ? ' current' : '')} key={item.key} onClick={() => { setTask(i); setPhotoError('') }}>
      {item.item.status === 'ok' ? <Check size={15} /> : item.item.status === 'issue' ? <CircleAlert size={15} /> : <Circle size={12} />}<span>{item.label}</span>
    </button>)}</div>
    <div className="task-content"><div className="task-step">任务 {task + 1} / {rows.length}</div><h3>{row.label}</h3><p>{row.description}</p>
      <div className="status-picker">{statuses.map(status => <button key={status} className={row.item.status === status ? 'status-active ' + status : ''} aria-pressed={row.item.status === status} onClick={() => setEntry(row.key, { status })}>{statusLabels[status]}</button>)}</div>
      <label className="field task-note"><span>验货备注</span><textarea value={row.item.note} onChange={e => setEntry(row.key, { note: e.target.value })} placeholder="例如右下角有划痕，约 5 毫米" /></label>
      {row.item.photo ? <div className="inspection-photo"><img src={row.item.photo} alt={row.label + '验货照片'} /><button className="icon-button" aria-label="移除验货照片" onClick={() => setEntry(row.key, { photo: undefined })}><Trash2 size={16} /></button></div> : <div className="wrap-actions"><label className="button secondary small file-button"><Camera size={16} /> 拍照记录<input type="file" accept="image/*" capture="environment" aria-label="拍照记录问题" onChange={e => e.target.files?.[0] && void addPhoto(e.target.files[0], row.key)} /></label><label className="button secondary small file-button"><ImagePlus size={16} /> 上传照片<input type="file" accept="image/*" aria-label="上传验货照片" onChange={e => e.target.files?.[0] && void addPhoto(e.target.files[0], row.key)} /></label></div>}
      {photoError && <p className="error-text" role="alert">{photoError}</p>}
    </div>
    <div className="task-nav"><button className="button secondary small" disabled={task === 0} onClick={() => { setTask(task - 1); setPhotoError('') }}><ChevronLeft size={16} /> 上一项</button><button className="button secondary small" disabled={task === rows.length - 1} onClick={() => { setTask(task + 1); setPhotoError('') }}>下一项 <ChevronRight size={16} /></button></div>
    <p className="fine-print">商品外观照片可作为记录，电池、账号锁和内部故障仍需现场实测。</p>
  </section>
}

export function InspectionProgress({ draft }: { draft: Draft }) {
  const rows = inspectionRows(draft)
  const passed = rows.filter(row => row.item.status === 'ok').length
  const issues = rows.filter(row => row.item.status === 'issue')
  return <section className="panel inspection-progress" id="inspection-result">
    <h2><ClipboardCheck size={19}/> 验货结果</h2>
    <div className="progress-label"><span>已检查</span><strong>{passed + issues.length} / {rows.length} 项</strong></div>
    <progress max={rows.length} value={passed + issues.length} aria-label="已检查任务" />
    <div className="inspection-counts"><span><b>{passed}</b>正常</span><span><b>{issues.length}</b>存在问题</span><span><b>{rows.length - passed - issues.length}</b>未检查</span></div>
    {issues.length > 0 && <p className="fine-print">待复核 · {issues.map(row => row.label).join('、')}</p>}
    <dl className="receipt-metrics"><div><dt>交易价格</dt><dd>{yuan(draft.values.price)}</dd></div><div><dt>参考价格</dt><dd>{yuan(draft.values.reference)}</dd></div></dl>
  </section>
}

export function ScenarioPage({ draft, update, onScan, onReport }: { draft: Draft; update: Dispatch<SetStateAction<Draft>>; onScan: () => void; onReport: () => void }) {
  const scene = getScenario(draft.id)!
  const result = calculateDraft(draft)
  const meal = draft.id === 'buffet' ? draft.meal ?? sampleMeal('manual') : undefined
  const focused = ['buffet', 'prepaid', 'discount', 'inspection'].includes(draft.id)
  const [formVersion, setFormVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const setValue = (key: string, value: number) => update(previous => ({ ...previous, values: { ...previous.values, [key]: value } }))
  const setNote = (key: string, value: string) => update(previous => ({ ...previous, notes: { ...previous.notes, [key]: value } }))
  const changePlan = (index: number, key: string, value: Plan[string]) => update(previous => ({ ...previous, plans: previous.plans.map((p, i) => i === index ? { ...p, [key]: value } : p) }))
  const toggleCheck = (label: string) => update(previous => ({ ...previous, checks: previous.checks.includes(label) ? previous.checks.filter(check => check !== label) : [...previous.checks, label] }))
  const activity = <div className="workspace-activity" key={'activity-' + formVersion}>
    {meal ? <MenuBoard meal={meal} setMeal={change => update(previous => ({ ...previous, meal: change(previous.meal ?? sampleMeal('manual')) }))} />
      : draft.id === 'prepaid' ? <PunchBoard draft={draft} result={result} setValue={setValue} />
      : draft.id === 'discount' ? <CartBoard draft={draft} result={result} setValue={setValue} />
      : draft.id === 'inspection' ? <InspectionChecklist draft={draft} update={update} />
      : <ScenarioActivity draft={draft} result={result} setValue={setValue} changePlan={changePlan} />}
  </div>
  const summary = <div className="stack workspace-summary">
    {draft.id === 'inspection' && <InspectionProgress draft={draft}/>}
    <SpendReceipt draft={draft} result={result} />
    {draft.id === 'subscription' && result.trend && <details className="panel formulas"><summary>查看订阅时长模拟 <ChevronDown size={16}/></summary><TrendChart trend={result.trend}/><p className="fine-print">{result.simulation}</p></details>}
    <details className="panel formulas"><summary><FileText size={17} /> 计算依据 <ChevronDown size={16} /></summary><ul>{result.formula.map(line => <li key={line}>{line}</li>)}</ul></details>
    <button className="button primary report-cta" onClick={onReport}><FileText size={19} /> {draft.id === 'inspection' ? '生成二手验货报告' : '生成消费报告'} <ArrowRight size={18} /></button>
  </div>
  return <main className={'container page calculator-page scene-' + draft.id + (['buffet', 'inspection'].includes(draft.id) ? ' has-mobile-result' : '')}>
    <a className="back-link" href="#/scenarios"><ArrowLeft size={17} /> 所有消费场景</a>
    <div className={'detail-intro theme-' + groups[scene.group].theme}><Art className="detail-art" name={sceneArt[draft.id]} /><div className="detail-title"><h1>{scene.title}</h1><p>{scene.description}</p></div>
      <div className="wrap-actions">
        <button className="button secondary" onClick={() => { update(sample(scene)); setFormVersion(v => v + 1); setNotice('已载入示例数据') }}><FlaskConical size={17} /> 试用示例</button>
        {scene.scan && <button className="button primary" onClick={onScan}><ScanLine size={17} /> 拍照识别</button>}
      </div>
    </div>
    {notice && <div className="inline-notice" role="status"><Check size={16} /> {notice}<button className="icon-button" onClick={() => setNotice('')} aria-label="关闭提示">×</button></div>}
    {!!draft.scanFilled && <p className="inline-notice"><ScanLine size={16} /> 已从图片填入 {draft.scanFilled} 项。其他输入沿用表单当前值，请按本次消费核对。</p>}
    <div className={'workspace-grid ' + (focused ? 'focused-grid' : 'other-grid')}>
      <div className="stack" key={formVersion}>
        {(scene.fields.length > 0 || scene.note) && <section className="panel">
          <h2><Settings2 size={19} /> {draft.id === 'inspection' ? '商品与价格' : '基础设置'}</h2>
          {meal && <label className="field full-field"><span>普通点餐估算</span><select value={meal.mode} onChange={e => update(previous => ({ ...previous, meal: { ...meal, mode: e.target.value as typeof meal.mode } }))}><option value="menu">根据菜品估算</option><option value="manual">手动填写人均预算</option></select></label>}
          {draft.id === 'prepaid' && <div className="prepaid-types">
            <label className="field"><span>套餐类型</span><select aria-label="套餐类型" value={draft.notes.passType ?? '自定义'} onChange={event => {
              const type = event.target.value
              const months: Record<string, number> = { 月卡: 1, 季卡: 3, 年卡: 12 }
              update(previous => ({ ...previous, values: { ...previous.values, months: months[type] ?? previous.values.months, ...(type === '次卡' ? { limit: previous.values.limit || 10 } : {}) }, notes: { ...previous.notes, passType: type } }))
            }}>{['自定义', '次卡', '月卡', '季卡', '年卡'].map(type => <option key={type}>{type}</option>)}</select></label>
          </div>}
          {scene.note && <label className="field full-field"><span>{scene.note.label}</span><input type="text" value={draft.notes[scene.note.key] ?? ''} placeholder={scene.note.placeholder} onChange={event => setNote(scene.note!.key, event.target.value)} /></label>}
          <div className="field-grid">{scene.fields.filter(field => !(meal?.mode === 'menu' && field.key === 'normal')).map(field => field.key === 'cancel'
            ? <label className="check-box full-field" key={field.key}><input type="checkbox" checked={Boolean(draft.values.cancel)} onChange={e => setValue('cancel', +e.target.checked)} />{field.label}</label>
            : <NumberField key={field.key} field={field} value={draft.values[field.key]} set={value => setValue(field.key, value)} />)}</div>
        </section>}
        {scene.plans && <section className="panel">
          <h2><ListChecks size={19} /> {draft.id === 'tickets' ? '景点与票价' : scene.plans.noun + '设置'}</h2>
          {draft.plans.map((plan, index) => <div className="plan" key={index}>
            <div className="plan-top"><span>{String.fromCharCode(65 + index)}</span><input value={String(plan.name)} aria-label={scene.plans!.noun + (index + 1) + '名称'} onChange={e => changePlan(index, 'name', e.target.value)} />{draft.plans.length > 1 && <button className="icon-button" aria-label={'移除 ' + plan.name} onClick={() => update(previous => ({ ...previous, plans: previous.plans.filter((_, i) => i !== index) }))}><Trash2 size={16} /></button>}</div>
            <div className="field-grid">{scene.plans!.fields.map(field => 'unit' in field
              ? <NumberField key={field.key} field={field} value={Number(plan[field.key])} set={value => changePlan(index, field.key, value)} />
              : <label className={'check-box' + (draft.id === 'tickets' ? '' : ' full-field')} key={field.key}><input type="checkbox" checked={Boolean(plan[field.key])} onChange={e => changePlan(index, field.key, e.target.checked)} />{field.label}</label>)}</div>
          </div>)}
          {draft.plans.length < scene.plans.limit && <button className="button secondary dashed" onClick={() => update(previous => ({ ...previous, plans: [...previous.plans, newPlan(scene, previous.plans.length, scene.plans!.noun + ' ' + String.fromCharCode(65 + previous.plans.length))] }))}><Plus size={17} /> 添加{scene.plans.noun}</button>}
        </section>}
      </div>
      {focused ? <>{activity}{summary}</> : <div className="stack">{activity}{summary}</div>}
    </div>
        <section className="panel terms calculator-terms"><h2><ListChecks size={19} /> 需要核实的条件 <small>{draft.checks.length}/{scene.checks.length}</small></h2>
          {draft.notes.scanTerms && <p className="fine-print">图片可见文字：{draft.notes.scanTerms}</p>}
          <div className="checks">{scene.checks.map(label => <label className="check-box" key={label}><input type="checkbox" checked={draft.checks.includes(label)} onChange={() => toggleCheck(label)} />{label}</label>)}</div>
          {draft.id === 'prepaid' && <div className="field-grid policy-inputs">{prepaidPolicies.map(policy => <label className="field" key={policy.key}><span>{policy.label}</span><select value={draft.notes[policy.key] ?? '待确认'} onChange={e => setNote(policy.key, e.target.value)}>{['待确认', '允许', '不允许', '有条件允许'].map(value => <option key={value}>{value}</option>)}</select></label>)}</div>}
        </section>
    {['buffet', 'inspection'].includes(draft.id) && <MobileResult draft={draft} result={result} onReport={onReport} />}
  </main>
}
