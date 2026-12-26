import TwelveLinks from './works/twelveLinks/TwelveLinks'
import './App.css'

const REPO_URL = 'https://github.com/fodaoru/yuanqi'

function App() {
  return (
    <div className="app">
      <div className="app-wash" aria-hidden="true" />

      <header className="site-header">
        <a className="brand" href="./" aria-label="缘起 · 返回本页顶部">
          <span className="brand-seal" aria-hidden="true">
            缘
          </span>
          <span className="brand-word">
            <span className="brand-name">缘起</span>
            <span className="brand-latin">YUANQI · 001</span>
          </span>
        </a>
        <div className="header-meta">
          <span>线条 · 第一图</span>
          <span className="header-dot" aria-hidden="true" />
          <span>十二因缘</span>
        </div>
      </header>

      <main className="site-main">
        <TwelveLinks />
      </main>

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
    </div>
  )
}

export default App
