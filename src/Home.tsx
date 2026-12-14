import { useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, ScanLine, Search, ShieldCheck, Tag, X } from 'lucide-react'
import { Art, asset, sceneArt } from './Art'
import { getScenario, groups, popular, scenarios } from './scenarios'
import type { ScenarioId } from './types'

export const scenarioLink = (id: ScenarioId) => '#/scenario/' + id
const stories = {
  buffet: ['自助餐值不值？', '按平时的食量，选一桌你想吃的。'],
  prepaid: ['健身卡要去几次？', '先打几个卡，算算每次花多少。'],
  inspection: ['买二手，先验货', '当面逐项检查，记下看见的问题。'],
  discount: ['满减真的省钱吗？', '把凑单的商品也算进账单。'],
  subscription: ['会员怎么买更省？', '按使用频率选月卡、季卡或年卡。'],
  installment: ['分期到底多花多少？', '把首付、每期金额和尾款算在一起。'],
}

export function Brand({ footer = false }: { footer?: boolean }) {
  return <a href="#/" className={'brand' + (footer ? ' brand-footer' : '')} aria-label="SpendWise 首页"><span className="brand-mark"><Tag size={19} strokeWidth={2.3} /></span><span>Spend<span className="brand-accent">Wise</span></span></a>
}

export function Header({ page }: { page: string }) {
  const links = [
    { label: '首页', href: '#/', active: !page }, 
    { label: '消费场景', href: '#/scenarios', active: ['scenarios', 'scenario'].includes(page) },
    { label: '拍照识别', href: '#/scanner', active: page === 'scanner' },
    { label: '我的报告', href: '#/history', active: ['history', 'report', 'saved'].includes(page) },
  ]
  return <header className="site-header"><div className="container header-inner">
    <Brand />
    <nav aria-label="主导航">{links.map(link => <a href={link.href} key={link.href} className={link.active ? 'active' : ''} aria-current={link.active ? 'page' : undefined}>{link.label}</a>)}</nav>
  </div></header>
}

export function Footer() {
  return <footer className="site-footer"><div className="container footer-inner">
    <div><Brand footer /><p>买之前，先算清楚。</p></div>
    <span>Qoder 高校创造力大赛 · Hack4Good</span>
    <a href="#/scanner"><ShieldCheck size={15} /> 图片在本地处理</a>
  </div></footer>
}

function ScenarioCard({ id, large = false }: { id: ScenarioId; large?: boolean }) {
  const scene = getScenario(id)!
  const story = stories[id as keyof typeof stories]
  return <a className={'scene-card ' + (large ? 'illustrated-card' : 'compact-card') + ' scene-' + id} href={scenarioLink(id)}>
    <div className="card-art"><Art name={sceneArt[id]} /></div>
    <div className="card-copy"><h3>{large && story ? story[0] : scene.title}</h3><p>{large && story ? story[1] : scene.description}</p></div>
    <span className="scene-arrow"><ArrowUpRight size={17} strokeWidth={1.8} /></span>
  </a>
}

export function Home() {
  return <>
    <section className="hero"><div className="container hero-inner">
      <div className="hero-copy">
        <span className="hero-kicker"><Tag size={15} /> 买之前，先算清楚</span>
        <h1>今天，你想<br /><span>算清哪笔账？</span></h1>
        <p>用清晰的计算和实用的小工具，<br className="desktop-break" />帮你判断消费是否划算、避开常见的坑。</p>
        <div className="hero-actions"><a href="#/scenarios" className="button primary">开始计算 <ArrowRight size={18} /></a><a href="#/scanner" className="button secondary"><ScanLine size={18} /> 拍照识别</a></div>
      </div>
      <img className="dining-hero" src={asset('images/dining-hero.webp')} alt="年轻人在餐桌前用筷子夹起寿司，桌上摆着牛排、饮料和账单" fetchPriority="high" width="690" height="440" />
    </div></section>
    <section className="container home-scenes">
      <div className="section-heading"><div><h2>热门消费场景</h2><p>挑一笔最近想算的账。</p></div><a href="#/scenarios" className="text-link">查看全部 <ArrowRight size={16} /></a></div>
      <div className="featured-grid">{popular.map(id => <ScenarioCard id={id} large key={id} />)}</div>
    </section>
    <section className="container home-library">
      <div className="section-heading"><div><h2>全部消费场景</h2><p>从买东西到出门玩，15 种花钱时用得上的小工具。</p></div></div>
      <SceneLibrary />
    </section>
    <div className="container home-bottom"><div className="scan-banner"><Art name="camera" /><div><h2>手上有报价截图？</h2><p>拍一下，核对价格和条款，再用计算器算清楚。</p></div><a href="#/scanner" className="button secondary">试用拍照识别 <ArrowRight size={17} /></a></div></div>
  </>
}

function SceneLibrary({ illustrated = false }: { illustrated?: boolean }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState(-1)
  const word = query.trim().toLowerCase()
  const matched = scenarios.filter(s => (group === -1 || group === s.group) && (s.title + ' ' + s.tags + ' ' + s.description).toLowerCase().includes(word))
  const spotlight = illustrated ? popular.filter(id => matched.some(scene => scene.id === id)) : []
  const compact = matched.filter(scene => !spotlight.includes(scene.id))
  const labels = ['套餐与预付', '商品与二手', '优惠与日常', '生活与出行']
  return <>
    <div className="filter-panel"><div className="filters" aria-label="类别筛选"><button className={group < 0 ? 'selected' : ''} aria-pressed={group < 0} onClick={() => setGroup(-1)}>全部 15</button>{groups.map((g, index) => <button key={g.name} className={group === index ? 'selected' : ''} aria-label={g.name} aria-pressed={group === index} onClick={() => setGroup(index)}><g.icon size={16} />{labels[index]}</button>)}</div>
      <label className="search-box"><Search size={18} /><input placeholder="搜索健身、二手、优惠券…" aria-label="搜索消费场景" value={query} onChange={e => setQuery(e.target.value)} />{query && <button type="button" className="icon-button" onClick={() => setQuery('')} aria-label="清空搜索"><X size={17} /></button>}</label>
    </div>
    {matched.length ? <div className="library-cards">
      {spotlight.length > 0 && <div className="featured-grid">{spotlight.map(id => <ScenarioCard id={id} key={id} large />)}</div>}
      {compact.length > 0 && <div className="scene-grid">{compact.map(scene => <ScenarioCard id={scene.id} key={scene.id} />)}</div>}
    </div> : <div className="panel empty"><Search size={28} /><h2>没有找到相关场景</h2><button className="button secondary" onClick={() => { setQuery(''); setGroup(-1) }}>查看全部场景 <ArrowDown size={16} /></button></div>}
  </>
}

export function ScenariosPage() {
  return <main className="container page">
    <div className="page-intro library-intro"><div><h1>消费场景</h1><p>选一笔消费，算清实际要花多少。</p></div><Art name="cart" /></div>
    <SceneLibrary illustrated />
  </main>
}
