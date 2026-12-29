import { useEffect, useState } from 'react'
import IndexPage from './works/index/IndexPage'
import TwelveLinks from './works/twelveLinks/TwelveLinks'
import YiHeXiang from './works/yiHeXiang/YiHeXiang'
import Kong from './works/kong/Kong'
import FeiWo from './works/feiwo/FeiWo'
import WuChang from './works/wuchang/WuChang'
import WuDeWuShi from './works/wudewushi/WuDeWuShi'
import WuShengWuMie from './works/wushengwumie/WuShengWuMie'
import BuJingGuan from './works/bujingguan/BuJingGuan'
import { WORKS, isWorkRoute, type WorkRoute } from './works/catalogue'
import './App.css'

const REPO_URL = 'https://github.com/fodaoru/yuanqi'

type AppRoute = WorkRoute | 'index'

const ROUTE_META: Record<
  AppRoute,
  { title: string; theme: string; color: string; appClass: string }
> = {
  index: {
    title: '缘起 · 八图',
    theme: 'day',
    color: '#f4ecda',
    appClass: 'app',
  },
  'twelve-links': {
    title: '缘起 · 十二因缘',
    theme: 'day',
    color: '#f4ecda',
    appClass: 'app',
  },
  yihexiang: {
    title: '一合相 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
  kong: {
    title: '一即一切 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
  feiwo: {
    title: '非我 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
  wuchang: {
    title: '无常观 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
  wudewushi: {
    title: '无得无失 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
  wushengwumie: {
    title: '无生无灭 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
  bujingguan: {
    title: '不净观 · 缘起',
    theme: 'wushengwumie',
    color: '#f4ecda',
    appClass: 'app app--wushengwumie',
  },
}

function routeFromHash(): AppRoute {
  const part = window.location.hash.replace(/^#\/?/, '').split('/')[0]
  if (part === '' || part === 'index') return 'index'
  return isWorkRoute(part) ? part : 'index'
}

function App() {
  const [route, setRoute] = useState<AppRoute>(() => routeFromHash())
  const isIndex = route === 'index'
  const activeIndex = isIndex
    ? -1
    : WORKS.findIndex((work) => work.route === route)
  const current = activeIndex >= 0 ? WORKS[activeIndex] : null
  const previous = activeIndex > 0 ? WORKS[activeIndex - 1] : null
  const next =
    activeIndex >= 0 && activeIndex < WORKS.length - 1
      ? WORKS[activeIndex + 1]
      : null

  useEffect(() => {
    const handleHashChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const meta = ROUTE_META[route]
    document.title = meta.title
    document.body.dataset.theme = meta.theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', meta.color)
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [route])

  let page = <IndexPage />
  if (route === 'twelve-links') page = <TwelveLinks />
  else if (route === 'yihexiang') page = <YiHeXiang />
  else if (route === 'kong') page = <Kong />
  else if (route === 'feiwo') page = <FeiWo />
  else if (route === 'wuchang') page = <WuChang />
  else if (route === 'wudewushi') page = <WuDeWuShi />
  else if (route === 'wushengwumie') page = <WuShengWuMie />
  else if (route === 'bujingguan') page = <BuJingGuan />

  return (
    <div className={ROUTE_META[route].appClass}>
      <div className="app-wash" aria-hidden="true" />

      <header className="site-header">
        <a
          className="brand"
          href="#/"
          aria-label={isIndex ? '缘起 · 作品目录' : '缘起 · 返回作品目录'}
        >
          <span className="brand-seal" aria-hidden="true">
            缘
          </span>
          <span className="brand-word">
            <span className="brand-name">缘起</span>
            <span className="brand-latin">YUANQI · 001—008</span>
          </span>
        </a>

        {isIndex ? (
          <nav className="chapter-nav chapter-nav--cover" aria-label="开始">
            <a className="chapter-nav-start" href="#/twelve-links">
              开始阅读 <span className="chapter-nav-arrow" aria-hidden="true">→</span>
            </a>
          </nav>
        ) : current ? (
          <nav className="chapter-nav" aria-label="目录与翻页">
            <a className="chapter-nav-home" href="#/">
              目录
            </a>
            <span className="chapter-nav-sep" aria-hidden="true">
              ·
            </span>
            <span
              className="chapter-nav-count"
              aria-label={`第 ${Number(current.index)} 图，共 ${WORKS.length} 图`}
            >
              {current.index} / {String(WORKS.length).padStart(2, '0')}
            </span>
            {previous ? (
              <a
                className="chapter-nav-step"
                href={`#/${previous.route}`}
                aria-label={`上一图：${previous.label}`}
                title={`上一图：${previous.label}`}
              >
                <span className="chapter-nav-arrow" aria-hidden="true">←</span>
                <span className="chapter-nav-label">{previous.label}</span>
              </a>
            ) : null}
            {next ? (
              <a
                className="chapter-nav-step"
                href={`#/${next.route}`}
                aria-label={`下一图：${next.label}`}
                title={`下一图：${next.label}`}
              >
                <span className="chapter-nav-label">{next.label}</span>
                <span className="chapter-nav-arrow" aria-hidden="true">→</span>
              </a>
            ) : null}
          </nav>
        ) : null}
      </header>

      <main className="site-main">{page}</main>

      {route === 'twelve-links' && (
        <footer className="site-footer">
          <p className="source-line">
            <span className="source-label">经云</span>
            <span>此有故彼有，此生故彼生；此无故彼无，此灭故彼灭。</span>
            <span className="source-cite">《杂阿含经》</span>
          </p>
          <a
            className="footer-link"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            源码 <span aria-hidden="true">↗</span>
          </a>
        </footer>
      )}
    </div>
  )
}

export default App
