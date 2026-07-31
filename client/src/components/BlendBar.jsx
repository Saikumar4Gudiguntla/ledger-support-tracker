export default function BlendBar({ localPct = 0, offshorePct = 0, showLegend = false }) {
  return (
    <div>
      <div className="blend-bar" title={`Local ${localPct}% · Offshore ${offshorePct}%`}>
        <div className="blend-bar-local" style={{ width: `${localPct}%` }} />
        <div className="blend-bar-offshore" style={{ width: `${offshorePct}%` }} />
      </div>
      {showLegend && (
        <div className="blend-legend">
          <span>
            <span className="legend-dot" style={{ background: 'var(--local)' }} />
            Local {localPct}%
          </span>
          <span>
            <span className="legend-dot" style={{ background: 'var(--offshore)' }} />
            Offshore {offshorePct}%
          </span>
        </div>
      )}
    </div>
  );
}
