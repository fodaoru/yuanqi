import { useEffect, useState } from 'react'
import TwelveLinks from './works/twelveLinks/TwelveLinks'
import YiHeXiang from './works/yiHeXiang/YiHeXiang'
import Kong from './works/kong/Kong'
import FeiWo from './works/feiwo/FeiWo'
import WuChang from './works/wuchang/WuChang'
import './App.css'

const REPO_URL = 'https://github.com/fodaoru/yuanqi'

type WorkRoute = 'twelve-links' | 'yihexiang' | 'kong' | 'feiwo' | 'wuchang'

const navigation: { route: WorkRoute; index: string; label: string }[] = [
  { route: 'twelve-links', index: '01', label: '十二因缘' },
  { route: 'yihexiang', index: '02', label: '一合相' },
  { route: 'kong', index: '03', label: '一即一切' },
  { route: 'feiwo', index: '04', label: '非我' },
  { route: 'wuchang', index: '05', label: '无常观' },
]

function routeFromHash(): WorkRoute {
  const part = window.location.hash.replace(/^#\/?/, '').split('/')[0]
  if (
    part === 'yihexiang' ||
    part === 'kong' ||
    part === 'feiwo' ||
    part === 'wuchang'
  ) {
    return part
  }
  return 'twelve-links'
}

function App() {
  const [route, setRoute] = useState<WorkRoute>(() => routeFromHash())
  const isNight = route === 'yihexiang'
  const isKong = route === 'kong'
  const isFeiWo = route === 'feiwo'
  const isWuChang = route === 'wuchang'

  useEffect(() => {
    const handleHashChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    document.title = isNight
      ? '一合相 · 缘起'
      : isKong
        ? '一即一切 · 缘起'
        : isFeiWo
          ? '非我 · 缘起'
          : isWuChang
            ? '无常观 · 缘起'
            : '缘起 · 十二因缘'
    document.body.dataset.theme = isNight
      ? 'night'
      : isKong
        ? 'kong'
        : isFeiWo
          ? 'feiwo'
          : isWuChang
            ? 'wuchang'
            : 'day'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        'content',
        isNight
          ? '#15110d'
          : isKong
            ? '#e8ece5'
            : isFeiWo
              ? '#eee5d9'
              : isWuChang
                ? '#e8eceb'
                : '#f1ebde',
      )
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [isNight, isKong, isFeiWo, isWuChang])

  const appClass = isNight
    ? 'app app--night'
    : isKong
      ? 'app app--kong'
      : isFeiWo
        ? 'app app--feiwo'
        : isWuChang
          ? 'app app--wuchang'
          : 'app'

  return (
    <div className={appClass}>
      <div className="app-wash" aria-hidden="true" />

      <header className="site-header">
        <a
          className="brand"
          href="#/twelve-links"
          aria-label="缘起 · 第一图 十二因缘"
        >
          <span className="brand-seal" aria-hidden="true">
            缘
          </span>
          <span className="brand-word">
            <span className="brand-name">缘起</span>
            <span className="brand-latin">YUANQI · 001—005</span>
          </span>
        </a>

        <nav className="site-nav" aria-label="作品">
          {navigation.map((item) => {
            const active = route === item.route
            return (
              <a
                key={item.route}
                href={`#/${item.route}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="site-nav-index">{item.index}</span>
                {item.label}
              </a>
            )
          })}
        </nav>
      </header>

      <main className="site-main">
        {isNight ? (
          <YiHeXiang />
        ) : isKong ? (
          <Kong />
        ) : isFeiWo ? (
          <FeiWo />
        ) : isWuChang ? (
          <WuChang />
        ) : (
          <TwelveLinks />
        )}
      </main>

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
