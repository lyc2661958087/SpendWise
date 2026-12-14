import { useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, ClipboardCopy, Download, FileText, FolderOpen, Save, Trash2 } from 'lucide-react'
import { Art, sceneArt, type ArtName } from './Art'
import { yuan } from './calculations'
import { TrendChart } from './Charts'
import { SpendReceipt } from './Experiences'
import { scenarioLink } from './Home'
import { loadImage } from './image'
import { calculateDraft } from './meal'
import { inspectionRows, InspectionProgress } from './ScenarioPage'
import { getScenario, prepaidPolicies, productKind } from './scenarios'
import type { Draft, Saved } from './types'

type Section = { title: string; lines: string[] }
const statusText = { ok: '正常', issue: '存在问题', todo: '未检查' }
const dateFormat = (iso: string) => new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

export function reportContent(draft: Draft) {
  const scene = getScenario(draft.id)!
  const result = calculateDraft(draft)
  const inspection = draft.id === 'inspection'
  const title = inspection ? '二手商品验货报告' : '消费避坑报告'
  const fromMenu = draft.id === 'buffet' && draft.meal?.mode === 'menu'
  const core = scene.fields.filter(field => !fromMenu || field.key !== 'normal').map(field => field.key === 'cancel'
    ? field.label + '：' + (draft.values.cancel ? '是' : '否')
    : field.label + '：' + draft.values[field.key] + ' ' + field.unit)
  if (scene.note && draft.notes[scene.note.key]) core.unshift(scene.note.label + '：' + draft.notes[scene.note.key])
  if (draft.notes.passType) core.unshift('套餐类型：' + draft.notes.passType)
  if (inspection) core.unshift('商品类别：' + productKind(draft.kind).label)
  const sections: Section[] = []
  if (fromMenu) {
    const selected = draft.meal!.items.filter(item => item.quantity > 0)
    sections.push({ title: '本桌菜品', lines: selected.length
      ? selected.map(item => item.name + ' × ' + item.quantity + ' 份 · 单价 ' + yuan(item.price))
      : ['本次未选择菜品'] })
  }
  if (core.length) sections.push({ title: '核心输入', lines: core })
  for (const [i, plan] of draft.plans.entries()) {
    sections.push({
      title: String(plan.name || '方案 ' + (i + 1)),
      lines: scene.plans!.fields.map(field => field.label + '：' + ('unit' in field ? plan[field.key] + ' ' + field.unit : plan[field.key] ? '是' : '否')),
    })
  }
  if (inspection) {
    const rows = inspectionRows(draft)
    const complete = rows.filter(row => row.item.status !== 'todo').length
    sections.push({
      title: '现场验货 · ' + complete + '/' + rows.length + ' 项已检查',
      lines: [
        ...rows.map(row => statusText[row.item.status] + ' · ' + row.label + (row.item.note ? '：' + row.item.note : '')),
        '设备锁、电池和内部故障需要现场测试。交易前复测存在问题及尚未检查的项目。',
      ],
    })
  }
  const pending = scene.checks.filter(label => !draft.checks.includes(label))
  sections.push({
    title: '消费提示与待核实条件',
    lines: [
      result.detail,
      ...(result.simulation ? [result.simulation] : []),
      ...pending.map(label => '待核实 · ' + label),
      ...draft.checks.map(label => '已核实 · ' + label),
      ...(draft.id === 'prepaid' ? prepaidPolicies.map(policy => policy.label + '：' + (draft.notes[policy.key] ?? '待确认')) : []),
      ...(draft.notes.scanTerms ? ['图片可见条款 · ' + draft.notes.scanTerms] : []),
    ],
  })
  sections.push({ title: '计算依据', lines: result.formula })
  return { scene, result, title, sections }
}

async function reportPng(draft: Draft, date: string) {
  const { title, scene, result, sections } = reportContent(draft)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const width = 800
  const left = 64
  const max = width - left * 2
  const fonts = '"Microsoft YaHei","PingFang SC",sans-serif'
  type Row = { text: string; color: string; font: string; y: number }
  const rows: Row[] = []
  let y = 74
  function write(text: string, size = 22, color = '#526256', bold = false) {
    const font = (bold ? 'bold ' : '') + size + 'px ' + fonts
    ctx.font = font
    let line = ''
    for (const char of text.replace(/\s+/g, ' ')) {
      if (ctx.measureText(line + char).width > max) {
        rows.push({ text: line, color, font, y })
        y += size * 1.55
        line = ''
      }
      line += char
    }
    rows.push({ text: line, color, font, y })
    y += size * 1.55
  }
  write('SpendWise  /  ' + scene.title, 21, '#236746', true)
  write(title, 42, '#26332b', true)
  write(dateFormat(date), 19, '#687367')
  y += 24
  const topResult = y - 19
  write(result.headline, 29, '#236746', true)
  write(result.detail)
  y += 17
  const bottomResult = y - 14
  write('方案费用对比', 27, '#26332b', true)
  const best = Math.min(...result.options.map(option => option.value))
  const min = Math.min(0, best)
  const highest = Math.max(0, ...result.options.map(option => option.value))
  const absolute = highest - min || 1
  const bars = result.options.map(option => {
    write(option.label + '   ' + yuan(option.value), 27, '#26332b', true)
    const bar = { y, start: (Math.min(0, option.value) - min) / absolute, width: Math.abs(option.value) / absolute, best: option.value === best }
    y += 27
    return bar
  })
  y += 14
  for (const metric of result.metrics) write(metric.label + '：' + metric.value, 21)
  for (const section of sections) {
    y += 20
    write(section.title, 27, '#26332b', true)
    for (const line of section.lines) write(line, 21)
  }
  const photos = draft.id === 'inspection' ? await Promise.all(inspectionRows(draft).filter(row => row.item.photo).map(async row => {
    return { label: row.label, image: await loadImage(row.item.photo!) }
  })) : []
  const images = photos.map(photo => {
    y += 20
    write('验货照片 · ' + photo.label, 22, '#26332b', true)
    const height = Math.min(340, photo.image.height * max / photo.image.width)
    const placement = { ...photo, y, height, width: height * photo.image.width / photo.image.height }
    y += height + 12
    return placement
  })
  canvas.width = width
  canvas.height = Math.ceil(y + 42)
  ctx.fillStyle = '#fff8ee'
  ctx.fillRect(0, 0, width, canvas.height)
  ctx.fillStyle = '#236746'
  ctx.fillRect(0, 0, width, 9)
  ctx.fillStyle = result.tone === 'caution' ? '#ffefd6' : '#e9f4e7'
  ctx.beginPath()
  ctx.roundRect(left - 20, topResult, max + 40, bottomResult - topResult, 16)
  ctx.fill()
  ctx.textBaseline = 'top'
  for (const row of rows) {
    ctx.font = row.font
    ctx.fillStyle = row.color
    ctx.fillText(row.text, left, row.y)
  }
  for (const bar of bars) {
    ctx.fillStyle = '#eae7df'
    ctx.fillRect(left, bar.y, max, 10)
    ctx.fillStyle = bar.best ? '#236746' : '#efab62'
    ctx.fillRect(left + max * bar.start, bar.y, max * bar.width, 10)
  }
  for (const image of images) ctx.drawImage(image.image, left, image.y, image.width, image.height)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve))
  if (!blob) throw new Error('PNG export failed')
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'SpendWise-' + scene.title + '.png'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ReportPage({ draft, date, onSave, onReopen }: {
  draft: Draft; date?: string; onSave: () => void; onReopen: () => void
}) {
  const { scene, result, title, sections } = reportContent(draft)
  const [notice, setNotice] = useState('')
  const [working, setWorking] = useState(false)
  const [generated] = useState(() => date ?? new Date().toISOString())
  async function exportPng() {
    setWorking(true)
    try {
      await reportPng(draft, generated)
      setNotice('PNG 报告已生成')
    } catch {
      setNotice('导出失败。请重试，或复制文字总结。')
    } finally {
      setWorking(false)
    }
  }
  async function copy() {
    const output = [
      'SpendWise · ' + title, scene.title, result.headline, result.detail, '',
      ...result.options.map(option => option.label + '：' + yuan(option.value)),
      ...result.metrics.map(metric => metric.label + '：' + metric.value),
      ...sections.flatMap(section => ['', section.title, ...section.lines]),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(output)
      setNotice('文字总结已复制')
    } catch {
      setNotice('浏览器无法访问剪贴板，请选择报告文字后手动复制。')
    }
  }
  function save() {
    try {
      onSave()
      setNotice('已保存到我的报告')
    } catch {
      setNotice('本地存储空间不足，请删除部分旧报告后重试。')
    }
  }
  return <main className="container page report-page">
    <a className="back-link" href={date ? '#/history' : scenarioLink(draft.id)}><ArrowLeft size={17} /> {date ? '我的报告' : '返回计算器'}</a>
    <div className={'report-cover scene-' + scene.id}>
      <div className="page-intro"><p>{scene.title} · {dateFormat(generated)}</p><h1>{title}</h1><strong>{result.headline}</strong></div>
      <Art name={draft.id === 'inspection' ? draft.kind as ArtName : sceneArt[scene.id]} />
    </div>
    <div className="report-actions wrap-actions">
      <button className="button primary" disabled={working} onClick={() => void exportPng()}><Download size={18} /> {working ? '正在生成…' : '下载 PNG'}</button>
      <button className="button secondary" onClick={() => void copy()}><ClipboardCopy size={17} /> 复制总结</button>
      {!date && <button className="button secondary" onClick={save}><Save size={17} /> 保存记录</button>}
      <button className="button secondary" onClick={onReopen}>重新计算 <ArrowRight size={17} /></button>
    </div>
    {notice && <p className="inline-notice" role="status"><Check size={16} /> {notice}</p>}
    <div className="report-calculation">
      <SpendReceipt result={result} draft={draft} live={false}/>
      {draft.id === 'inspection' ? <InspectionProgress draft={draft}/>
        : draft.meal?.mode === 'menu' ? <section className="panel report-menu"><Art name="sushi"/><h2>本桌菜品</h2><ul className="report-lines">{sections[0].lines.map((line, i) => <li key={i}>{line}</li>)}</ul></section>
        : result.trend && <section className="panel"><h2>情景模拟</h2><TrendChart trend={result.trend}/>{result.simulation && <p className="fine-print">{result.simulation}</p>}</section>}
    </div>
    <div className="report-section-grid">
      {sections.filter(section => section.title !== '本桌菜品').map((section, i) => <section className="panel" key={i}><h2><FileText size={17} /> {section.title}</h2><ul className="report-lines">{section.lines.map((line, index) => <li key={index}>{line}</li>)}</ul></section>)}
    </div>
    {draft.id === 'inspection' && inspectionRows(draft).some(row => row.item.photo) && <section className="panel"><h2>验货照片</h2><div className="evidence-grid">{inspectionRows(draft).filter(row => row.item.photo).map(row => <figure key={row.key}><img src={row.item.photo} alt={row.label + '验货照片'} /><figcaption>{row.label}</figcaption></figure>)}</div></section>}
    <a href="#/scenarios" className="button secondary">返回场景列表 <ArrowRight size={17} /></a>
  </main>
}

export function HistoryPage({ records, remove }: { records: Saved[]; remove: (key: string) => void }) {
  const [confirm, setConfirm] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('')
  const scenes = [...new Set(records.map(record => record.draft.id))]
  const visible = records.filter(record => !filter || record.draft.id === filter)
  function deleteRecord(key: string) {
    try {
      if (filter && visible.length === 1) setFilter('')
      remove(key)
      setConfirm('')
    } catch { setNotice('无法更新本地记录，请重试。') }
  }
  return <main className="container page">
    <div className="page-intro library-intro history-intro"><div><h1>我的报告</h1><p>收藏已经算清的账，随时翻回来看看。</p></div><Art name="bill"/></div>
    {notice && <p role="alert" className="error-text">{notice}</p>}
    {records.length ? <><label className="field history-filter"><span>按消费场景筛选</span><select value={filter} onChange={event => setFilter(event.target.value)}><option value="">所有已收藏场景</option>{scenes.map(id => <option key={id} value={id}>{getScenario(id)!.title}</option>)}</select></label>
    <div className="history-grid">{visible.map(record => {
      const { result, scene } = reportContent(record.draft)
      return <article className={'panel history-card scene-' + scene.id} key={record.key}>
        <span className="history-icon"><Art name={sceneArt[scene.id]}/></span>
        <div><h2>{scene.title}</h2><p><CalendarDays size={14} /> {dateFormat(record.date)}</p></div>
        <strong>{result.headline}</strong><p>{result.detail}</p>
        <div className="wrap-actions">
          <a className="button secondary small" href={'#/saved/' + record.key}>查看报告 <ArrowRight size={16} /></a>
          {confirm === record.key ? <><button className="button danger small" onClick={() => deleteRecord(record.key)}>确认删除</button><button className="button secondary small" onClick={() => setConfirm('')}>取消</button></> : <button className="icon-button" aria-label={'删除 ' + scene.title} onClick={() => setConfirm(record.key)}><Trash2 size={17} /></button>}
        </div>
      </article>
    })}</div></> : <section className="panel empty"><FolderOpen size={36} /><h2>还没有保存的报告</h2><p>完成一次计算后，生成报告并保存到这里。</p><a className="button primary" href="#/scenarios">浏览消费场景 <ArrowRight size={17} /></a></section>}
  </main>
}
