import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, Check, Crop as CropIcon, ImagePlus, RotateCw, ScanLine, ShieldCheck, Trash2, X, ZoomIn } from 'lucide-react'
import { fullCrop, loadImage, transformImage, type Crop } from './image'
import { Art } from './Art'
import { extractFields, type Extracted } from './ocr-fields'
import { demos, scenarios } from './scenarios'
import type { ScenarioId } from './types'

export const asset = (path: string) => new URL(import.meta.env.BASE_URL + path, document.baseURI).href
const scanScenes = scenarios.filter(scene => scene.scan)
const stageLabels: Record<string, string> = {
  'loading tesseract core': '加载本地识别引擎',
  'initializing tesseract': '初始化识别引擎',
  'loading language traineddata': '加载中英文字库',
  'initializing api': '准备识别',
  'recognizing text': '识别图片文字',
}

async function recognize(canvas: HTMLCanvasElement, progress: (stage: string, progress: number) => void) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(['chi_sim', 'eng'], 1, {
    workerPath: asset('ocr/worker.min.js'), corePath: asset('ocr'), langPath: asset('ocr'), workerBlobURL: false,
    logger: message => progress(stageLabels[message.status] ?? message.status, message.progress),
    errorHandler: () => {},
  })
  try {
    const { data } = await worker.recognize(canvas)
    return data.text
  } finally {
    await worker.terminate()
  }
}

type Props = {
  initialId?: ScenarioId
  planNames?: string[]
  apply: (id: ScenarioId, fields: Extracted[], index: number) => void
}

export function ScanPanel({ initialId, planNames, apply }: Props) {
  const [id, setId] = useState<ScenarioId>(initialId ?? 'prepaid')
  const [img, setImage] = useState<HTMLImageElement>()
  const [text, setText] = useState('')
  const [fields, setFields] = useState<Extracted[]>([])
  const [planIndex, setPlanIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [crop, setCrop] = useState<Crop>(fullCrop)
  const [zoom, setZoom] = useState(false)
  const [cropping, setCropping] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const preview = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!img || !preview.current) return
    const rendered = transformImage(img, rotation, crop, 850)
    const canvas = preview.current
    canvas.width = rendered.width
    canvas.height = rendered.height
    canvas.getContext('2d')!.drawImage(rendered, 0, 0)
  }, [img, rotation, crop])

  function resetResult() {
    setText(''); setFields([]); setFinished(false); setError('')
  }

  async function scan(source: HTMLImageElement, rot: number, rect: Crop, scene: ScenarioId) {
    resetResult()
    setBusy(true)
    setProgress(0)
    setStage('准备图片')
    try {
      const recognized = await recognize(transformImage(source, rot, rect), (label, value) => { setStage(label); setProgress(Math.round(value * 100)) })
      setText(recognized)
      setFields(extractFields(scene, recognized))
      setFinished(true)
    } catch {
      setError('识别未完成。请重试，或换一张文字更清晰的图片。')
    } finally {
      setBusy(false)
    }
  }

  async function openImage(url: string, auto?: ScenarioId) {
    resetResult()
    setBusy(true)
    setStage('读取图片')
    setProgress(0)
    setCrop(fullCrop); setRotation(0); setZoom(false); setCropping(false)
    try {
      const loaded = await loadImage(url)
      setImage(loaded)
      if (auto) { setId(auto); await scan(loaded, 0, fullCrop, auto) }
    } catch {
      setImage(undefined)
      setError('无法读取图片，请选择清晰的 JPG、PNG 或 WebP 文件。')
    } finally {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url)
      setBusy(false)
    }
  }

  function upload(file: File) {
    if (!file.type.startsWith('image/')) { setError('请选择图片文件。'); return }
    void openImage(URL.createObjectURL(file))
  }

  function cropValue(key: keyof Crop, value: number) {
    setCrop(previous => {
      const next = { ...previous, [key]: value }
      next.w = Math.min(next.w, 100 - next.x)
      next.h = Math.min(next.h, 100 - next.y)
      return next
    })
  }

  const visibleTerms = ['prepaid', 'subscription', 'beauty', 'mobile', 'hotel'].includes(id)
    ? text.split(/\r?\n/).filter(line => /退款|停[卡课]|转让|续费|取消|另收/.test(line.replace(/\s/g, ''))).map(line => line.trim()).join(' · ')
    : ''
  const validFields = fields.filter(field => field.value.trim() && (field.scope === 'notes' || Number.isFinite(Number(field.value)) && Number(field.value) >= 0))

  return <>
    <ol className="scan-steps" aria-label="识别步骤">
      {['选取图片', '核对信息', '填入计算器'].map((label, i) => <li className={i === (finished ? 1 : 0) ? 'active' : ''} aria-current={i === (finished ? 1 : 0) ? 'step' : undefined} key={label}><span>{i + 1}</span>{label}</li>)}
    </ol>
    <label className="field scan-select"><span>对应消费场景</span><select value={id} disabled={Boolean(initialId) || busy} onChange={e => {
      const next = e.target.value as ScenarioId
      setId(next); setFields(extractFields(next, text))
    }}>{scanScenes.map(scene => <option key={scene.id} value={scene.id}>{scene.title}</option>)}</select></label>
    <div className="workspace-grid scanner-grid">
      <section className="panel">
        <h2><Camera size={19} /> 图片与预览</h2>
        {img ? <div className={'image-preview' + (zoom ? ' zoom' : '')}><canvas ref={preview} aria-label="图片预览" /></div> : <div className="drop-zone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!busy && e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]) }}>
          <Art name="camera" /><strong>上传报价截图或拍一张照片</strong><p>也可以把图片拖到这里。</p>
        </div>}
        {img && <div className="image-tools">
          <button className="button secondary small" disabled={busy} onClick={() => { setRotation(r => (r + 90) % 360); setCrop(fullCrop); resetResult() }}><RotateCw size={16} /> 旋转</button>
          <button className="button secondary small" disabled={busy} aria-pressed={cropping} onClick={() => setCropping(!cropping)}><CropIcon size={16} /> 裁剪</button>
          <button className="button secondary small" aria-pressed={zoom} onClick={() => setZoom(!zoom)}><ZoomIn size={16} /> {zoom ? '适合窗口' : '放大'}</button>
          <button className="icon-button" disabled={busy} aria-label="删除图片" onClick={() => { setImage(undefined); resetResult() }}><Trash2 size={17} /></button>
        </div>}
        {img && cropping && <div className="crop-tools">
          {([['x', '左边距'], ['y', '上边距'], ['w', '保留宽度'], ['h', '保留高度']] as const).map(([key, label]) => <label key={key}><span>{label} {crop[key]}%</span><input aria-label={label} type="range" min={key === 'w' || key === 'h' ? 5 : 0} max={key === 'w' ? 100 - crop.x : key === 'h' ? 100 - crop.y : 95} value={crop[key]} disabled={busy} onChange={e => { cropValue(key, +e.target.value); resetResult() }} /></label>)}
          <button className="button secondary small" onClick={() => { setCrop(fullCrop); resetResult() }} disabled={busy}>恢复完整图片</button>
        </div>}
        <div className="wrap-actions scan-actions">
          <label className="button secondary file-button"><ImagePlus size={17} /> {img ? '换一张' : '上传截图'}<input type="file" accept="image/*" disabled={busy} aria-label="选择识别图片" onChange={e => { if (e.target.files?.[0]) upload(e.target.files[0]); e.target.value = '' }} /></label>
          <label className={'button file-button ' + (img ? 'secondary' : 'primary')}><Camera size={17} /> 拍照<input type="file" accept="image/*" capture="environment" disabled={busy} aria-label="拍照识别图片" onChange={e => { if (e.target.files?.[0]) upload(e.target.files[0]); e.target.value = '' }} /></label>
          {img && <button className="button primary" disabled={busy} onClick={() => void scan(img, rotation, crop, id)}><ScanLine size={17} /> 开始识别</button>}
        </div>
        {busy && <div className="scan-progress" role="status"><div className="progress-label"><span>{stage}</span><strong>{progress}%</strong></div><progress max={100} value={progress} aria-label="识别进度" /></div>}
        {error && <p className="error-text" role="alert">{error}</p>}
        <p className="fine-print with-icon"><ShieldCheck size={16} /> 图片在此浏览器内识别。</p>
      </section>
      <section className="panel scan-result">
        <h2><ScanLine size={19} /> 核对识别结果</h2>
        {finished ? <>
          <label className="field"><span>识别文字（可修改）</span><textarea rows={5} value={text} onChange={e => setText(e.target.value)} placeholder="图片中未提取到文字" /></label>
          <button className="button secondary small" onClick={() => setFields(extractFields(id, text))}>按文字重新提取</button>
          <h3>可填入的字段 <small>{fields.length} 项</small></h3>
          {fields.length ? <div className="extracted-fields">{fields.map((field, i) => <label className="field extracted-field" key={field.scope + field.key}>
            <span>{field.label}</span><input type={field.scope === 'notes' ? 'text' : 'number'} min="0" step=".01" value={field.value} onChange={e => setFields(fields.map((entry, index) => index === i ? { ...entry, value: e.target.value } : entry))} /><small>原文：{field.evidence}</small>
          </label>)}</div> : <p className="fine-print">未找到该场景的明确字段，可修改识别文字重新提取，或继续手动填写。</p>}
          {visibleTerms && <p className="fine-print">图片可见条款：{visibleTerms}</p>}
          {fields.some(field => field.scope === 'plans') && planNames && planNames.length > 1 && <label className="field"><span>填入方案</span><select value={planIndex} onChange={e => setPlanIndex(+e.target.value)}>{planNames.map((name, i) => <option key={i} value={i}>{name}</option>)}</select></label>}
          <button className="button primary" onClick={() => apply(id, visibleTerms ? [...validFields, { key: 'scanTerms', value: visibleTerms, scope: 'notes', label: '可见条款', evidence: visibleTerms }] : validFields, planIndex)}><Check size={17} /> {fields.length || visibleTerms ? '确认填入计算器' : '前往手动填写'} <ArrowRight size={17} /></button>
        </> : <div className="scan-empty"><Art name="bill"/><strong>{busy ? '正在读取图片上的文字' : '识别后可在这里核对'}</strong><p>检查价格、次数和期限，再填进计算器。</p></div>}
      </section>
    </div>
    {(!initialId || demos.some(demo => demo.id === initialId)) && <section className="panel demo-panel"><h2>试用拍照识别</h2>
      <div className="demo-grid">{demos.filter(demo => !initialId || demo.id === initialId).map(demo => <button className="demo-card" disabled={busy} key={demo.id} onClick={() => void openImage(asset('demos/' + demo.image), demo.id)}><img src={asset('demos/' + demo.image)} alt="" /><strong>{demo.label}</strong><span>识别示例 <ArrowRight size={14} /></span></button>)}</div>
    </section>}
  </>
}

export function ScannerPage(props: Props) {
  return <main className="container page"><div className="page-intro library-intro scanner-intro"><div><h1>拍照识别</h1><p>拍下价签、菜单或购物截图，读出你要用的数字。</p></div><Art name="camera"/></div><ScanPanel {...props} /></main>
}

export function ScannerDialog(props: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current!.showModal() }, [])
  return <dialog ref={dialog} className="scan-dialog" onCancel={props.close}>
    <div className="dialog-head"><h2><ScanLine size={21} /> 拍照识别</h2><button className="icon-button" aria-label="关闭拍照识别" onClick={props.close}><X size={22} /></button></div>
    <ScanPanel {...props} />
  </dialog>
}
