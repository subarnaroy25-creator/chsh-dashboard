import React, { useEffect, useState } from "react";
import data from "./chshData.js";

const chartWidth = 920;
const chartHeight = 360;
const chartPadding = 28;
const detailHashPrefix = "#detail=";
const chartModes = ["sValue", "all", "zz", "zx", "xz", "xx"];
const observableDefinitions = [
  { key: "zz", label: "⟨ZZ⟩", color: "#2dd4bf" },
  { key: "zx", label: "⟨ZX⟩", color: "#60a5fa" },
  { key: "xz", label: "⟨XZ⟩", color: "#fb7185" },
  { key: "xx", label: "⟨XX⟩", color: "#f59e0b" },
];

function scaleX(angleDeg) {
  return chartPadding + (angleDeg / 360) * (chartWidth - chartPadding * 2);
}

function scaleY(sValue) {
  return scaleWithinRange(sValue, -3, 3);
}

function scaleWithinRange(value, min, max) {
  const ratio = (value - min) / (max - min);
  return chartHeight - chartPadding - ratio * (chartHeight - chartPadding * 2);
}

function formatWindow(window) {
  return `${window.startDeg.toFixed(1)}° to ${window.endDeg.toFixed(1)}°`;
}

function findNearestSample(samples, angle) {
  return samples.reduce((closest, sample) => {
    if (!closest) {
      return sample;
    }

    return Math.abs(sample.angleDeg - angle) < Math.abs(closest.angleDeg - angle)
      ? sample
      : closest;
  }, null);
}

function buildPath(samples, accessor, min = -3, max = 3) {
  return samples
    .map((sample, index) => {
      const command = index === 0 ? "M" : "L";
      return `${command} ${scaleX(sample.angleDeg)} ${scaleWithinRange(accessor(sample), min, max)}`;
    })
    .join(" ");
}

function computeObservables(angleDeg) {
  const angleRad = (angleDeg * Math.PI) / 180;
  const zz = Math.cos(angleRad);
  const zx = Math.sin(angleRad);
  const xz = -Math.sin(angleRad);
  const xx = Math.cos(angleRad);
  const sValue = zz - zx + xz + xx;

  return {
    angleDeg,
    angleRad,
    zz,
    zx,
    xz,
    xx,
    sValue,
    absoluteS: Math.abs(sValue),
    quantumAdvantage: Math.abs(sValue) > 2 + 1e-9,
    blochVector: {
      x: Math.cos(angleRad),
      y: 0,
      z: Math.sin(angleRad),
    },
    bobVector: {
      x: 0,
      y: 0,
      z: 0,
    },
  };
}

const enrichedSamples = data.samples.map((sample) => ({
  ...computeObservables(sample.angleDeg),
  ...sample,
}));

function getChartModeMeta(chartMode) {
  if (chartMode === "sValue") {
    return {
      title: "CHSH score across angles",
      description: "The combined witness crosses beyond the classical limit when quantum advantage appears.",
      lines: [{ key: "sValue", label: "CHSH S", color: null, gradient: true }],
      min: -3,
      max: 3,
      showAdvantageBands: true,
      showClassicalBounds: true,
      yTicks: [-2, 0, 2],
    };
  }

  if (chartMode === "all") {
    return {
      title: "All four correlators",
      description: "This overlays the ingredients that combine into the CHSH witness.",
      lines: observableDefinitions,
      min: -1.1,
      max: 1.1,
      showAdvantageBands: false,
      showClassicalBounds: false,
      yTicks: [-1, 0, 1],
    };
  }

  const selectedObservable = observableDefinitions.find((definition) => definition.key === chartMode);
  return {
    title: `${selectedObservable.label} across angles`,
    description: "This isolates one expectation value so you can see exactly how it varies with Alice's rotation.",
    lines: [selectedObservable],
    min: -1.1,
    max: 1.1,
    showAdvantageBands: false,
    showClassicalBounds: false,
    yTicks: [-1, 0, 1],
  };
}

function getDetailAngleFromHash() {
  if (typeof window === "undefined") {
    return null;
  }

  if (!window.location.hash.startsWith(detailHashPrefix)) {
    return null;
  }

  const parsed = Number(window.location.hash.slice(detailHashPrefix.length));
  return Number.isFinite(parsed) ? parsed : null;
}

function YAxisLabel({ value }) {
  return (
    <div className="legend-line">
      <span className="legend-chip" />
      <span>{value}</span>
    </div>
  );
}

function MetricCard({ label, value, accent, detail }) {
  return (
    <div className={`metric-card metric-card--${accent}`}>
      <p className="eyebrow">{label}</p>
      <h3>{value}</h3>
      <p>{detail}</p>
    </div>
  );
}

function CircuitDiagram({ angleDeg }) {
  return (
    <svg
      className="circuit-diagram"
      viewBox="0 0 520 190"
      role="img"
      aria-label={`Qiskit circuit for angle ${angleDeg.toFixed(1)} degrees`}
    >
      <line x1="40" y1="65" x2="490" y2="65" className="circuit-wire" />
      <line x1="40" y1="130" x2="490" y2="130" className="circuit-wire" />

      <text x="16" y="69" className="circuit-label">q0</text>
      <text x="16" y="134" className="circuit-label">q1</text>

      <rect x="82" y="40" width="48" height="48" rx="10" className="circuit-gate" />
      <text x="106" y="70" textAnchor="middle" className="circuit-gate-text">H</text>

      <circle cx="195" cy="65" r="8" className="circuit-control" />
      <line x1="195" y1="65" x2="195" y2="130" className="circuit-link" />
      <circle cx="195" cy="130" r="18" className="circuit-target" />
      <line x1="195" y1="112" x2="195" y2="148" className="circuit-target-line" />
      <line x1="177" y1="130" x2="213" y2="130" className="circuit-target-line" />

      <rect x="280" y="40" width="96" height="48" rx="10" className="circuit-gate accent-gate" />
      <text x="328" y="61" textAnchor="middle" className="circuit-gate-text">Ry(θ)</text>
      <text x="328" y="79" textAnchor="middle" className="circuit-gate-subtext">{angleDeg.toFixed(1)}°</text>

      <text x="420" y="53" className="circuit-end-note">Bell pair</text>
      <text x="420" y="74" className="circuit-end-note">then rotate Alice</text>
    </svg>
  );
}

function MiniBlochSphere({ centerX, centerY, radius, title, subtitle, vector, showVector, showBobAxes }) {
  const px = centerX + vector.x * radius;
  const py = centerY - vector.z * radius;

  return (
    <>
      <circle cx={centerX} cy={centerY} r={radius} className="bloch-ring" />
      <ellipse cx={centerX} cy={centerY} rx={radius} ry="24" className="bloch-ring-secondary" />
      <line x1={centerX - radius - 10} y1={centerY} x2={centerX + radius + 10} y2={centerY} className="bloch-axis" />
      <line x1={centerX} y1={centerY - radius - 10} x2={centerX} y2={centerY + radius + 10} className="bloch-axis" />

      <text x={centerX - radius} y={centerY - radius - 18} className="bloch-caption">{title}</text>
      <text x={centerX - radius} y={centerY - radius - 2} className="bloch-caption-subtle">{subtitle}</text>
      <text x={centerX + radius + 14} y={centerY + 4} className="bloch-label x-axis">+X</text>
      <text x={centerX - 12} y={centerY - radius - 16} className="bloch-label z-axis">+Z</text>

      {showBobAxes && (
        <>
          <line x1={centerX} y1={centerY} x2={centerX} y2={centerY - radius} className="bloch-bob-z" />
          <line x1={centerX} y1={centerY} x2={centerX + radius} y2={centerY} className="bloch-bob-x" />
        </>
      )}

      {showVector ? (
        <>
          <line x1={centerX} y1={centerY} x2={px} y2={py} className="bloch-vector" />
          <circle cx={px} cy={py} r="7" className="bloch-point" />
        </>
      ) : (
        <>
          <circle cx={centerX} cy={centerY} r="8" className="bloch-mixed-point" />
          <text x={centerX - radius + 6} y={centerY + radius + 22} className="bloch-caption-subtle">
            No definite local direction
          </text>
        </>
      )}
    </>
  );
}

function BlochSphereProjection({ aliceVector, bobVector }) {
  return (
    <svg
      className="bloch-diagram"
      viewBox="0 0 500 250"
      role="img"
      aria-label="Bloch sphere projection of Alice and Bob qubit views"
    >
      <MiniBlochSphere
        centerX={135}
        centerY={135}
        radius={72}
        title="Alice"
        subtitle="Rotated measurement axis"
        vector={aliceVector}
        showVector={true}
        showBobAxes={false}
      />
      <MiniBlochSphere
        centerX={365}
        centerY={135}
        radius={72}
        title="Bob"
        subtitle="Local state is maximally mixed"
        vector={bobVector}
        showVector={false}
        showBobAxes={true}
      />
    </svg>
  );
}

function DetailView({ angle, onBack }) {
  const detail = computeObservables(angle);
  const statusText = detail.quantumAdvantage ? "Quantum advantage" : "Within classical bound";
  const arithmetic = `(${detail.zz.toFixed(3)}) - (${detail.zx.toFixed(3)}) + (${detail.xz.toFixed(3)}) + (${detail.xx.toFixed(3)})`;

  return (
    <main className="shell shell--detail">
      <section className="detail-header panel">
        <div>
          <p className="eyebrow">Detailed View</p>
          <h1>Breakdown at {detail.angleDeg.toFixed(1)}°</h1>
          <p className="hero-text">
            This page decomposes the selected curve point into the four CHSH observables,
            shows the circuit structure, and plots Alice&apos;s rotated measurement axis.
          </p>
        </div>
        <div className="detail-header-actions">
          <button className="back-button" type="button" onClick={onBack}>
            Back to curve
          </button>
          <div className={`spotlight-status ${detail.quantumAdvantage ? "is-advantage" : "is-classical"}`}>
            {statusText}
          </div>
        </div>
      </section>

      <div className="detail-grid">
        <section className="panel detail-math">
          <p className="eyebrow">Computation</p>
          <h2>Observable arithmetic</h2>
          <div className="detail-math-grid">
            <div className="detail-metric">
              <span className="detail-metric-label">⟨ZZ⟩</span>
              <strong>{detail.zz.toFixed(4)}</strong>
            </div>
            <div className="detail-metric">
              <span className="detail-metric-label">⟨ZX⟩</span>
              <strong>{detail.zx.toFixed(4)}</strong>
            </div>
            <div className="detail-metric">
              <span className="detail-metric-label">⟨XZ⟩</span>
              <strong>{detail.xz.toFixed(4)}</strong>
            </div>
            <div className="detail-metric">
              <span className="detail-metric-label">⟨XX⟩</span>
              <strong>{detail.xx.toFixed(4)}</strong>
            </div>
          </div>
          <div className="detail-formula">
            <p><code>S = ⟨ZZ⟩ - ⟨ZX⟩ + ⟨XZ⟩ + ⟨XX⟩</code></p>
            <p><code>{arithmetic}</code></p>
            <p><code>S = {detail.sValue.toFixed(4)}</code></p>
          </div>
        </section>

        <section className="panel">
          <p className="eyebrow">Circuit</p>
          <h2>Qiskit circuit structure</h2>
          <CircuitDiagram angleDeg={detail.angleDeg} />
        </section>

        <section className="panel">
          <p className="eyebrow">Bloch View</p>
          <h2>Alice and Bob qubit views</h2>
          <BlochSphereProjection aliceVector={detail.blochVector} bobVector={detail.bobVector} />
        </section>

        <section className="panel detail-notes">
          <p className="eyebrow">What this means</p>
          <h2>Reading the selected point</h2>
          <p>
            The Bell pair is created with <code>H</code> and <code>CX</code>. Then Alice&apos;s
            qubit is rotated by <code>Ry(θ)</code>, which changes the balance between the
            four expectation values used in the CHSH witness.
          </p>
          <p>
            When the final value crosses beyond <code>|S| = 2</code>, the correlations are no
            longer explainable by local hidden-variable models, which is why the dashboard marks
            that region as quantum advantage.
          </p>
          <p>
            Bob is shown differently from Alice on purpose. In this Bell-pair state, Bob does
            not have a definite standalone Bloch-vector direction. His local state is maximally
            mixed, so he sits at the center while his fixed <code>X</code> and <code>Z</code>
            reference axes remain visible.
          </p>
        </section>
      </div>
    </main>
  );
}

function Overview({ angle, setAngle, openDetail, chartMode, setChartMode }) {
  const activeSample = findNearestSample(enrichedSamples, angle);
  const chartMeta = getChartModeMeta(chartMode);
  const peakAngles = data.summary.maxAngleDegs.map((value) => `${value.toFixed(1)}°`).join(" and ");
  const linePaths = chartMeta.lines.map((line) => ({
    ...line,
    path: buildPath(enrichedSamples, (sample) => sample[line.key], chartMeta.min, chartMeta.max),
  }));

  function handleChartClick(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const viewBoxX = (clickX / rect.width) * chartWidth;
    const clampedX = Math.max(chartPadding, Math.min(chartWidth - chartPadding, viewBoxX));
    const clickedAngle = ((clampedX - chartPadding) / (chartWidth - chartPadding * 2)) * 360;
    openDetail(clickedAngle);
  }

  return (
    <main className="shell">
      <div className="dashboard-grid">
        <div className="main-column">
          <section className="hero-copy">
            <p className="eyebrow">Bell Test Dashboard</p>
            <h1>Where does quantum advantage appear in CHSH?</h1>
            <p className="hero-text">
              Move the angle slider to rotate Alice&apos;s measurement basis and see how the
              CHSH score changes. Quantum advantage appears when the curve goes beyond the
              classical limit of <code>|S| = 2</code>.
            </p>
          </section>

          <section className="controls panel">
            <div>
              <p className="eyebrow">Sweep angle</p>
              <h2>Rotate Alice&apos;s measurement axis</h2>
            </div>
            <label className="slider-wrap" htmlFor="angle-slider">
              <span>{angle.toFixed(1)}°</span>
              <input
                id="angle-slider"
                type="range"
                min="0"
                max="360"
                step="0.5"
                value={angle}
                onChange={(event) => setAngle(Number(event.target.value))}
              />
              <div className="slider-scale">
                <span>0°</span>
                <span>90°</span>
                <span>180°</span>
                <span>270°</span>
                <span>360°</span>
              </div>
            </label>
          </section>

          <section className="panel chart-panel">
            <div className="chart-header">
              <div>
                <p className="eyebrow">Simulation curve</p>
                <h2>{chartMeta.title}</h2>
                <p className="chart-description">
                  {chartMeta.description} Click anywhere on the chart for the full computation view.
                </p>
              </div>
              <div className="legend">
                {chartMeta.showAdvantageBands && <YAxisLabel value="Advantage region shaded in gold" />}
                {chartMeta.showClassicalBounds && <YAxisLabel value="Dashed lines show the classical limit ±2" />}
                {!chartMeta.showClassicalBounds &&
                  chartMeta.lines.map((line) => (
                    <div className="legend-line" key={line.key}>
                      <span className="legend-chip legend-chip--solid" style={{ background: line.color }} />
                      <span>{line.label}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="chart-filter" role="tablist" aria-label="Chart filter">
              {chartModes.map((mode) => {
                const labels = {
                  sValue: "CHSH S",
                  all: "All correlators",
                  zz: "⟨ZZ⟩",
                  zx: "⟨ZX⟩",
                  xz: "⟨XZ⟩",
                  xx: "⟨XX⟩",
                };

                return (
                  <button
                    key={mode}
                    type="button"
                    className={`filter-pill ${chartMode === mode ? "is-active" : ""}`}
                    onClick={() => setChartMode(mode)}
                  >
                    {labels[mode]}
                  </button>
                );
              })}
            </div>

            <svg
              className="chart chart--interactive"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="CHSH curve by angle"
              onClick={handleChartClick}
            >
              <defs>
                <linearGradient id="curveGradient" x1="0%" x2="100%" y1="0%" y2="0%">
                  <stop offset="0%" stopColor="#2dd4bf" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#fb7185" />
                </linearGradient>
              </defs>

              {chartMeta.showAdvantageBands &&
                data.summary.advantageWindows.map((window) => {
                  const x = scaleX(window.startDeg);
                  const width = scaleX(window.endDeg) - x;
                  return (
                    <rect
                      key={`${window.startDeg}-${window.endDeg}`}
                      x={x}
                      y={chartPadding}
                      width={width}
                      height={chartHeight - chartPadding * 2}
                      className="advantage-band"
                    />
                  );
                })}

              <line
                x1={chartPadding}
                x2={chartWidth - chartPadding}
                y1={scaleWithinRange(0, chartMeta.min, chartMeta.max)}
                y2={scaleWithinRange(0, chartMeta.min, chartMeta.max)}
                className="axis-line"
              />
              {chartMeta.showClassicalBounds && (
                <>
                  <line x1={chartPadding} x2={chartWidth - chartPadding} y1={scaleY(2)} y2={scaleY(2)} className="limit-line" />
                  <line x1={chartPadding} x2={chartWidth - chartPadding} y1={scaleY(-2)} y2={scaleY(-2)} className="limit-line" />
                </>
              )}

              {chartMeta.yTicks.map((tick) => (
                <g key={`y-${tick}`}>
                  <line
                    x1={chartPadding}
                    x2={chartWidth - chartPadding}
                    y1={scaleWithinRange(tick, chartMeta.min, chartMeta.max)}
                    y2={scaleWithinRange(tick, chartMeta.min, chartMeta.max)}
                    className="subtle-guide"
                  />
                  <text
                    x={10}
                    y={scaleWithinRange(tick, chartMeta.min, chartMeta.max) + 4}
                    className="tick-label tick-label--y"
                  >
                    {tick}
                  </text>
                </g>
              ))}

              {[0, 90, 180, 270, 360].map((tick) => (
                <g key={tick}>
                  <line
                    x1={scaleX(tick)}
                    x2={scaleX(tick)}
                    y1={chartPadding}
                    y2={chartHeight - chartPadding}
                    className="tick-line"
                  />
                  <text x={scaleX(tick)} y={chartHeight - 6} textAnchor="middle" className="tick-label">
                    {tick}°
                  </text>
                </g>
              ))}

              {linePaths.map((line) => (
                <g key={line.key}>
                  <path
                    d={line.path}
                    className="curve-shadow"
                    style={line.gradient ? undefined : { stroke: "rgba(0, 0, 0, 0.32)" }}
                  />
                  <path
                    d={line.path}
                    className={line.gradient ? "curve-line" : "observable-line"}
                    style={line.gradient ? undefined : { stroke: line.color }}
                  />
                </g>
              ))}

              {chartMode === "sValue" &&
                enrichedSamples
                  .filter((_, index) => index % 8 === 0)
                  .map((sample) => (
                    <circle
                      key={sample.angleDeg}
                      cx={scaleX(sample.angleDeg)}
                      cy={scaleY(sample.sValue)}
                      r="5.5"
                      className="curve-node-hit"
                      onClick={(event) => {
                        event.stopPropagation();
                        openDetail(sample.angleDeg);
                      }}
                    />
                  ))}

              {linePaths.map((line) => (
                <circle
                  key={`active-${line.key}`}
                  cx={scaleX(activeSample.angleDeg)}
                  cy={scaleWithinRange(activeSample[line.key], chartMeta.min, chartMeta.max)}
                  r={line.key === "sValue" ? "8" : "6.5"}
                  className={line.key === "sValue" ? "active-dot" : "active-dot active-dot--observable"}
                  style={line.gradient ? undefined : { stroke: line.color }}
                />
              ))}
            </svg>
          </section>
        </div>

        <aside className="sidebar">
          <section className="spotlight">
            <p className="eyebrow">Selected angle</p>
            <div className="spotlight-value">{activeSample.angleDeg.toFixed(1)}°</div>
            <div className={`spotlight-status ${activeSample.quantumAdvantage ? "is-advantage" : "is-classical"}`}>
              {activeSample.quantumAdvantage ? "Quantum advantage" : "Within classical bound"}
            </div>
            <p className="spotlight-detail">CHSH value S = {activeSample.sValue.toFixed(3)}</p>
          </section>

          <section className="metrics metrics--sidebar">
            <MetricCard
              label="Peak quantum violation"
              value={data.summary.maxAbsS.toFixed(3)}
              accent="gold"
              detail={`Reached at ${peakAngles}. The theoretical maximum is 2√2 ≈ 2.828.`}
            />
            <MetricCard
              label="Advantage windows"
              value={String(data.summary.advantageWindows.length)}
              accent="teal"
              detail={data.summary.advantageWindows.map(formatWindow).join(" • ")}
            />
            <MetricCard
              label="Classical threshold"
              value="|S| = 2"
              accent="rose"
              detail="Anything above this boundary cannot be explained by local hidden-variable models."
            />
          </section>

          <section className="panel insights">
            <div>
              <p className="eyebrow">Interpretation</p>
              <h2>What the curve is telling us</h2>
            </div>
            <div className="insight-grid insight-grid--sidebar">
              <p>
                Quantum advantage begins just after <strong>90°</strong> and <strong>270°</strong>.
                At those boundaries the system exactly touches the classical limit, so the violation
                starts once the rotation moves beyond them.
              </p>
              <p>
                The strongest violation appears at <strong>135°</strong> and <strong>315°</strong>,
                where the CHSH score reaches <strong>{data.summary.maxAbsS.toFixed(3)}</strong>.
              </p>
              <p>
                Click any curve point to open a dedicated detail page for that angle, including
                the full observable arithmetic and the matching circuit structure.
              </p>
              <p>
                Use the filter above the chart to switch from the overall CHSH witness to the
                individual correlators that build it.
              </p>
              <p>
                Formula hint: <code>{data.summary.formulaHint}</code>
              </p>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

export default function App() {
  const [angle, setAngle] = useState(135);
  const [detailAngle, setDetailAngle] = useState(getDetailAngleFromHash());
  const [chartMode, setChartMode] = useState("sValue");

  useEffect(() => {
    function syncFromHash() {
      const hashAngle = getDetailAngleFromHash();
      if (hashAngle === null) {
        setDetailAngle(null);
        return;
      }

      const sample = findNearestSample(enrichedSamples, hashAngle);
      setDetailAngle(sample.angleDeg);
      setAngle(sample.angleDeg);
    }

    window.addEventListener("hashchange", syncFromHash);
    syncFromHash();

    return () => {
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, []);

  function openDetail(clickedAngle) {
    const sample = findNearestSample(enrichedSamples, clickedAngle);
    setAngle(sample.angleDeg);
    setDetailAngle(sample.angleDeg);
    window.location.hash = `${detailHashPrefix}${sample.angleDeg.toFixed(1)}`;
  }

  function closeDetail() {
    setDetailAngle(null);
    if (window.location.hash.startsWith(detailHashPrefix)) {
      history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }

  if (detailAngle !== null) {
    return <DetailView angle={detailAngle} onBack={closeDetail} />;
  }

  return (
    <Overview
      angle={angle}
      setAngle={setAngle}
      openDetail={openDetail}
      chartMode={chartMode}
      setChartMode={setChartMode}
    />
  );
}
