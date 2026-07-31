const STATUS_MAP = {
  Signed: { cls: 'pill-signed', label: 'Signed' },
  'Sent Estimates': { cls: 'pill-estimates', label: 'Sent Estimates' },
  Prospect: { cls: 'pill-prospect', label: 'Not Signed' },
  Lost: { cls: 'pill-lost', label: 'Lost' },
  on_track: { cls: 'pill-ontrack', label: 'On track' },
  at_risk: { cls: 'pill-atrisk', label: 'At risk' },
  over_budget: { cls: 'pill-over', label: 'Over budget' },
};

export default function StatusPill({ status }) {
  const info = STATUS_MAP[status] || { cls: 'pill-lost', label: status };
  return (
    <span className={`pill ${info.cls}`}>
      <span className="pill-dot" />
      {info.label}
    </span>
  );
}
