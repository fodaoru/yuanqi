import { WORKS } from '../catalogue'
import './IndexPage.css'

export default function IndexPage() {
  return (
    <section className="catalogue" aria-labelledby="catalogue-title">
      <div className="catalogue-inner">
        <div className="catalogue-grid">
          <header className="catalogue-hero">
            <p className="catalogue-eyebrow">
              <span className="catalogue-eyebrow-rule" aria-hidden="true" />
              作品目录 · 八图
            </p>
            <h1 id="catalogue-title">缘起</h1>
            <p className="catalogue-lead">
              从十二因缘，
              <br />
              到不净观。
            </p>
            <p className="catalogue-intro">
              用线条、运动与一点触摸，
              <br />
              来形象地呈现缘起、无常、
              <br />
              无我、不净与无生灭的观照。
            </p>
          </header>

          <ol className="catalogue-list">
            {WORKS.map((work) => (
              <li key={work.route}>
                <a
                  className="catalogue-item"
                  href={`#/${work.route}`}
                  aria-label={`第${work.index}图 ${work.label}：${work.blurb}`}
                >
                  <span className="catalogue-number" aria-hidden="true">
                    {work.index}
                  </span>
                  <span className="catalogue-copy">
                    <span className="catalogue-title">{work.label}</span>
                    <span className="catalogue-blurb">{work.blurb}</span>
                  </span>
                  <span className="catalogue-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>

        <footer className="catalogue-footer">
          <p>此有故彼有，此生故彼生；此无故彼无，此灭故彼灭。</p>
          <span className="catalogue-cite">《杂阿含经》</span>
        </footer>
      </div>
    </section>
  )
}
