import { lazy, Suspense, useEffect, useState, type SetStateAction } from 'react'
import { Footer, Header, Home, ScenariosPage, scenarioLink } from './Home'
import { normalizeInput, ScenarioPage } from './ScenarioPage'
import { HistoryPage, ReportPage } from './Reports'
import { getScenario, sample } from './scenarios'
import { sampleMeal } from './meal'
import type { Extracted } from './ocr-fields'
import type { Draft, Saved, ScenarioId } from './types'

const ScannerPage = lazy(() => import('./Scanner').then(module => ({ default: module.ScannerPage })))
const ScannerDialog = lazy(() => import('./Scanner').then(module => ({ default: module.ScannerDialog })))
const storageKey = 'spendwise.reports.v1'
const route = () => location.hash.replace(/^#\/?/, '').split('/')

function loadSaved(): Saved[] {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [[page, arg], setRoute] = useState(route)
  const [drafts, setDrafts] = useState<Partial<Record<ScenarioId, Draft>>>({})
  const [saved, setSaved] = useState(loadSaved)
  const [scanner, setScanner] = useState(false)
  useEffect(() => {
    function sync() {
      setRoute(route())
      setScanner(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const scene = getScenario(arg)
  const draft = scene ? drafts[scene.id] ?? sample(scene) : undefined
  const archived = page === 'saved' ? saved.find(item => item.key === arg) : undefined

  function update(id: ScenarioId, change: SetStateAction<Draft>) {
    setDrafts(previous => ({ ...previous, [id]: typeof change === 'function' ? change(previous[id] ?? sample(getScenario(id)!)) : change }))
  }

  function fill(id: ScenarioId, fields: Extracted[], planIndex: number) {
    const scenario = getScenario(id)!
    update(id, previous => {
      const values = { ...previous.values }
      const notes = { ...previous.notes }
      const plans = previous.plans.map(plan => ({ ...plan }))
      for (const field of fields) {
        if (field.scope === 'notes') notes[field.key] = field.value
        if (field.scope === 'values') {
          const config = scenario.fields.find(config => config.key === field.key)
          if (config) values[field.key] = normalizeInput(config, Number(field.value))
        }
        if (field.scope === 'plans') {
          const config = scenario.plans?.fields.find(config => config.key === field.key)
          if (config && 'unit' in config && plans[planIndex]) plans[planIndex][field.key] = normalizeInput(config, Number(field.value))
        }
      }
      const meal = id === 'buffet' && fields.some(field => field.key === 'normal' && field.scope === 'values')
        ? { ...(previous.meal ?? sampleMeal()), mode: 'manual' as const }
        : previous.meal
      return { ...previous, values, notes, plans, meal, scanFilled: fields.length }
    })
    setScanner(false)
    location.hash = scenarioLink(id)
  }

  function saveList(records: Saved[]) {
    localStorage.setItem(storageKey, JSON.stringify(records))
    setSaved(records)
  }

  function saveDraft(report: Draft) {
    const key = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7)
    saveList([{ key, date: new Date().toISOString(), draft: report }, ...saved])
  }

  const fallback = <p className="container page" role="status">正在加载拍照识别…</p>
  return <div className="app">
    <Header page={page} />
    {page === 'scenarios' ? <ScenariosPage /> :
      page === 'scanner' ? <Suspense fallback={fallback}><ScannerPage apply={fill} /></Suspense> :
      page === 'scenario' && draft ? <ScenarioPage key={draft.id} draft={draft} update={change => update(draft.id, change)} onScan={() => setScanner(true)} onReport={() => { location.hash = '#/report/' + draft.id }} /> :
      page === 'report' && draft ? <ReportPage key={draft.id} draft={draft} onSave={() => saveDraft(draft)} onReopen={() => { location.hash = scenarioLink(draft.id) }} /> :
      archived ? <ReportPage key={archived.key} date={archived.date} draft={archived.draft} onSave={() => saveDraft(archived.draft)} onReopen={() => { update(archived.draft.id, archived.draft); location.hash = scenarioLink(archived.draft.id) }} /> :
      page === 'history' || page === 'saved' ? <HistoryPage records={saved} remove={key => saveList(saved.filter(record => record.key !== key))} /> :
      <main><Home /></main>}
    <Footer />
    {scanner && draft && <Suspense fallback={fallback}><ScannerDialog initialId={draft.id} planNames={draft.plans.map(plan => String(plan.name))} apply={fill} close={() => setScanner(false)} /></Suspense>}
  </div>
}
