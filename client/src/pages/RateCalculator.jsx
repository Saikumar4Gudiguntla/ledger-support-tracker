import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BlendBar from '../components/BlendBar.jsx';

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export default function RateCalculator() {
  const navigate = useNavigate();

  // Mode A: from actual hours + rates
  const [localHours, setLocalHours] = useState(40);
  const [localRate, setLocalRate] = useState(125);
  const [offshoreHours, setOffshoreHours] = useState(60);
  const [offshoreRate, setOffshoreRate] = useState(50);

  // Mode B: from a target split guideline (e.g. 40/60 local/offshore)
  const [totalHours, setTotalHours] = useState(100);
  const [localSplitPct, setLocalSplitPct] = useState(40);
  const [guideLocalRate, setGuideLocalRate] = useState(125);
  const [guideOffshoreRate, setGuideOffshoreRate] = useState(50);

  const modeA = useMemo(() => {
    const lh = Number(localHours) || 0;
    const oh = Number(offshoreHours) || 0;
    const lr = Number(localRate) || 0;
    const or_ = Number(offshoreRate) || 0;
    const localSubtotal = round2(lh * lr);
    const offshoreSubtotal = round2(oh * or_);
    const total = round2(localSubtotal + offshoreSubtotal);
    const hours = round2(lh + oh);
    const avg = hours > 0 ? round2(total / hours) : 0;
    const localPct = hours > 0 ? round2((lh / hours) * 100) : 0;
    const offshorePct = hours > 0 ? round2(100 - localPct) : 0;
    return { localSubtotal, offshoreSubtotal, total, hours, avg, localPct, offshorePct, lh, oh, lr, or_ };
  }, [localHours, offshoreHours, localRate, offshoreRate]);

  const modeB = useMemo(() => {
    const total = Number(totalHours) || 0;
    const pct = Math.min(100, Math.max(0, Number(localSplitPct) || 0));
    const lh = round2((total * pct) / 100);
    const oh = round2(total - lh);
    const lr = Number(guideLocalRate) || 0;
    const or_ = Number(guideOffshoreRate) || 0;
    const localSubtotal = round2(lh * lr);
    const offshoreSubtotal = round2(oh * or_);
    const grand = round2(localSubtotal + offshoreSubtotal);
    const avg = total > 0 ? round2(grand / total) : 0;
    return { lh, oh, localSubtotal, offshoreSubtotal, grand, avg, pct, offshorePct: round2(100 - pct), lr, or_ };
  }, [totalHours, localSplitPct, guideLocalRate, guideOffshoreRate]);

  function handleCreateContractFromModeA() {
    const params = new URLSearchParams({
      local_hours: modeA.lh,
      local_rate: modeA.lr,
      offshore_hours: modeA.oh,
      offshore_rate: modeA.or_,
    });
    navigate(`/contracts?${params.toString()}`);
  }

  function handleCreateContractFromModeB() {
    const params = new URLSearchParams({
      local_hours: modeB.lh,
      local_rate: modeB.lr,
      offshore_hours: modeB.oh,
      offshore_rate: modeB.or_,
    });
    navigate(`/contracts?${params.toString()}`);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Rate Calculator</h1>
          <p className="page-subtitle">Blend local and offshore hours into a single rate — seamlessly save as a contract.</p>
        </div>
      </div>

      <div className="calc-grid section-gap">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">From known hours</div>
          </div>
          <div style={{ padding: 18 }}>
            <div className="field-grid">
              <div className="field">
                <label>Local hours</label>
                <input className="mono" type="number" value={localHours} onChange={(e) => setLocalHours(e.target.value)} />
              </div>
              <div className="field">
                <label>Local rate ($/hr)</label>
                <input className="mono" type="number" value={localRate} onChange={(e) => setLocalRate(e.target.value)} />
              </div>
              <div className="field">
                <label>Offshore hours</label>
                <input className="mono" type="number" value={offshoreHours} onChange={(e) => setOffshoreHours(e.target.value)} />
              </div>
              <div className="field">
                <label>Offshore rate ($/hr)</label>
                <input className="mono" type="number" value={offshoreRate} onChange={(e) => setOffshoreRate(e.target.value)} />
              </div>
            </div>

            <div style={{ margin: '16px 0' }}>
              <BlendBar localPct={modeA.localPct} offshorePct={modeA.offshorePct} showLegend />
            </div>

            <div className="calc-result">
              <div className="calc-result-value">${modeA.avg}/hr</div>
              <div className="calc-result-label">Blended average rate</div>
            </div>
            <p className="text-soft" style={{ marginTop: 12 }}>
              <span className="mono">{modeA.hours}h</span> total ·{' '}
              <span className="mono">${modeA.total.toLocaleString()}</span> total value ·{' '}
              local ${modeA.localSubtotal.toLocaleString()} + offshore ${modeA.offshoreSubtotal.toLocaleString()}
            </p>

            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 12, justifyContent: 'center' }}
              onClick={handleCreateContractFromModeA}
            >
              + Create contract with this blend
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">From a guideline split</div>
          </div>
          <div style={{ padding: 18 }}>
            <div className="field-grid">
              <div className="field">
                <label>Total hours</label>
                <input className="mono" type="number" value={totalHours} onChange={(e) => setTotalHours(e.target.value)} />
              </div>
              <div className="field">
                <label>Local share (%)</label>
                <input
                  className="mono"
                  type="number"
                  min="0"
                  max="100"
                  value={localSplitPct}
                  onChange={(e) => setLocalSplitPct(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Local rate ($/hr)</label>
                <input className="mono" type="number" value={guideLocalRate} onChange={(e) => setGuideLocalRate(e.target.value)} />
              </div>
              <div className="field">
                <label>Offshore rate ($/hr)</label>
                <input className="mono" type="number" value={guideOffshoreRate} onChange={(e) => setGuideOffshoreRate(e.target.value)} />
              </div>
            </div>

            <div style={{ margin: '16px 0' }}>
              <BlendBar localPct={modeB.pct} offshorePct={modeB.offshorePct} showLegend />
            </div>

            <div className="calc-result">
              <div className="calc-result-value">${modeB.avg}/hr</div>
              <div className="calc-result-label">Blended average rate</div>
            </div>
            <p className="text-soft" style={{ marginTop: 12 }}>
              Implies <span className="mono">{modeB.lh}h</span> local + <span className="mono">{modeB.oh}h</span> offshore ·{' '}
              <span className="mono">${modeB.grand.toLocaleString()}</span> total value
            </p>

            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 12, justifyContent: 'center' }}
              onClick={handleCreateContractFromModeB}
            >
              + Create contract with this blend
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
