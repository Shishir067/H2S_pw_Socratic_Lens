import type { Definition, Source } from "@/lib/learn";

interface KnowledgeCompanionProps {
  sources: Source[];
  definitions: Definition[];
  summary: string[];
}

export default function KnowledgeCompanion({
  sources,
  definitions,
  summary,
}: KnowledgeCompanionProps) {
  return (
    <aside className="companion" aria-label="Live knowledge companion">
      <div className="companion-heading">
        <div>
          <p className="eyebrow">YOUR SIDEKICK</p>
          <h2>Knowledge companion</h2>
        </div>
        <span className="companion-icon" aria-hidden="true">◈</span>
      </div>

      <section className="knowledge-card sources-card" aria-labelledby="sources-title">
        <div className="card-heading">
          <span className="card-icon sources-icon" aria-hidden="true">↗</span>
          <div><h3 id="sources-title">Verified sources</h3><p>Grounded in Google Search</p></div>
          {sources.length > 0 && <span className="count-badge">{sources.length}</span>}
        </div>
        {sources.length ? (
          <ul className="source-list">
            {sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  <span>{source.title}</span><span className="external-icon" aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="card-empty">Sources will appear as you explore.</p>}
      </section>

      <section className="knowledge-card definitions-card" aria-labelledby="definitions-title">
        <div className="card-heading">
          <span className="card-icon definitions-icon" aria-hidden="true">Aa</span>
          <div><h3 id="definitions-title">Key definitions</h3><p>Your growing glossary</p></div>
          {definitions.length > 0 && <span className="count-badge">{definitions.length}</span>}
        </div>
        {definitions.length ? (
          <dl className="definition-list">
            {definitions.map((definition) => (
              <div className="definition-item" key={definition.term}>
                <dt>{definition.term}</dt><dd>{definition.meaning}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="card-empty">New terms will be gathered here.</p>}
      </section>

      <section className="knowledge-card summary-card" aria-labelledby="summary-title">
        <div className="card-heading">
          <span className="card-icon summary-icon" aria-hidden="true">☷</span>
          <div><h3 id="summary-title">Rolling summary</h3><p>The ideas you’ve touched</p></div>
        </div>
        {summary.length ? (
          <ul className="summary-list">
            {summary.map((item) => <li key={item}><span aria-hidden="true">✦</span>{item}</li>)}
          </ul>
        ) : <p className="card-empty">Your key takeaways will build here.</p>}
      </section>

      <p className="companion-footnote"><span aria-hidden="true">✦</span> A little progress, one question at a time.</p>
    </aside>
  );
}
