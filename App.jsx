import { useState, useEffect } from "react";

// ── Design tokens ──────────────────────────────────────────────
// Palette: deep carbon cockpit + amber telemetry accent + red warning
// Typography: monospace data face (JetBrains Mono) + clean sans (Inter)
// Signature: animated "fuel burn bar" that depletes as you set race length

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Inter:wght@300;400;600&display=swap');`;

const css = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0a0b0d; font-family: 'Inter', sans-serif; color: #e2e2e2; }

  .app { min-height: 100vh; background: #0a0b0d; }

  /* ── Header ── */
  .header {
    border-bottom: 1px solid #1e2025;
    padding: 18px 32px;
    display: flex; align-items: center; gap: 14px;
    background: #0d0e11;
  }
  .header-flag { font-size: 22px; }
  .header-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 13px; font-weight: 600; letter-spacing: 0.12em;
    color: #f5a623; text-transform: uppercase;
  }
  .header-sub { font-size: 11px; color: #555; margin-top: 2px; font-weight: 300; }

  /* ── Layout ── */
  .main { display: grid; grid-template-columns: 380px 1fr; gap: 0; min-height: calc(100vh - 57px); }
  @media (max-width: 820px) { .main { grid-template-columns: 1fr; } }

  /* ── Sidebar (inputs) ── */
  .sidebar {
    background: #0d0e11;
    border-right: 1px solid #1e2025;
    padding: 28px 24px;
    display: flex; flex-direction: column; gap: 24px;
    overflow-y: auto;
  }
  .section-label {
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px; font-weight: 700; letter-spacing: 0.15em;
    color: #f5a623; text-transform: uppercase; margin-bottom: 12px;
  }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field label { font-size: 12px; color: #888; font-weight: 400; }
  .field select, .field input {
    background: #13151a; border: 1px solid #252830;
    color: #e2e2e2; padding: 10px 12px; border-radius: 6px;
    font-family: 'Inter', sans-serif; font-size: 13px;
    outline: none; transition: border-color 0.15s;
    appearance: none; -webkit-appearance: none;
  }
  .field select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23555'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 30px; }
  .field select:focus, .field input:focus { border-color: #f5a623; }
  .field input[type=range] {
    padding: 0; border: none; background: transparent; cursor: pointer; accent-color: #f5a623;
  }
  .range-display {
    display: flex; justify-content: space-between; align-items: center;
  }
  .range-val {
    font-family: 'JetBrains Mono', monospace;
    font-size: 20px; font-weight: 700; color: #f5a623;
  }
  .range-unit { font-size: 11px; color: #555; }

  /* Fuel burn bar (signature element) */
  .fuel-bar-wrap { margin-top: 4px; }
  .fuel-bar-track { height: 4px; background: #1e2025; border-radius: 2px; overflow: hidden; }
  .fuel-bar-fill {
    height: 100%; border-radius: 2px;
    background: linear-gradient(90deg, #f5a623, #e05c2a);
    transition: width 0.4s ease;
  }
  .fuel-bar-label { font-size: 10px; color: #444; margin-top: 5px; font-family: 'JetBrains Mono', monospace; }

  /* Analyze button */
  .btn-analyze {
    background: #f5a623; color: #0a0b0d;
    border: none; padding: 13px 20px; border-radius: 8px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px; font-weight: 700; letter-spacing: 0.1em;
    cursor: pointer; transition: background 0.15s, transform 0.1s;
    text-transform: uppercase; margin-top: 4px;
  }
  .btn-analyze:hover { background: #ffc04a; }
  .btn-analyze:active { transform: scale(0.98); }
  .btn-analyze:disabled { background: #2a2c32; color: #555; cursor: not-allowed; }

  /* ── Results panel ── */
  .results {
    padding: 28px 32px;
    display: flex; flex-direction: column; gap: 20px;
    overflow-y: auto;
  }

  /* Empty state */
  .empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    gap: 12px; opacity: 0.35;
  }
  .empty-icon { font-size: 48px; }
  .empty-text { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #555; letter-spacing: 0.1em; }

  /* Loading */
  .loading {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 16px;
  }
  .spinner {
    width: 36px; height: 36px; border: 3px solid #1e2025;
    border-top-color: #f5a623; border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .loading-text { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #555; }

  /* Stat cards */
  .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
  .card {
    background: #0d0e11; border: 1px solid #1e2025;
    border-radius: 8px; padding: 16px;
  }
  .card-icon { font-size: 18px; margin-bottom: 8px; }
  .card-value {
    font-family: 'JetBrains Mono', monospace;
    font-size: 22px; font-weight: 700; color: #f5a623; line-height: 1;
  }
  .card-label { font-size: 11px; color: #666; margin-top: 5px; }

  /* Strategy blocks */
  .strategy-block {
    background: #0d0e11; border: 1px solid #1e2025;
    border-radius: 8px; padding: 20px;
  }
  .strategy-block h3 {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px; font-weight: 700; color: #f5a623;
    letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 14px;
  }
  .strategy-text {
    font-size: 13px; line-height: 1.75; color: #c8c8c8; white-space: pre-wrap;
  }

  /* Pit stop timeline */
  .pit-timeline { display: flex; flex-direction: column; gap: 10px; }
  .pit-stop-row {
    display: flex; align-items: flex-start; gap: 14px;
  }
  .pit-dot-col { display: flex; flex-direction: column; align-items: center; padding-top: 3px; }
  .pit-dot { width: 10px; height: 10px; border-radius: 50%; background: #f5a623; flex-shrink: 0; }
  .pit-line { width: 1px; flex: 1; background: #1e2025; min-height: 20px; margin-top: 4px; }
  .pit-content { flex: 1; padding-bottom: 10px; }
  .pit-lap {
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px; color: #888; margin-bottom: 3px;
  }
  .pit-desc { font-size: 13px; color: #d0d0d0; line-height: 1.5; }

  /* Warning / tip tags */
  .tag-warn {
    display: inline-block; background: #2a1500; border: 1px solid #5a2a00;
    color: #f5a623; font-size: 11px; font-family: 'JetBrains Mono', monospace;
    padding: 2px 8px; border-radius: 3px; margin-right: 6px; margin-bottom: 4px;
  }
  .tag-ok {
    display: inline-block; background: #0a1f0f; border: 1px solid #1a5a2a;
    color: #4caf7d; font-size: 11px; font-family: 'JetBrains Mono', monospace;
    padding: 2px 8px; border-radius: 3px; margin-right: 6px; margin-bottom: 4px;
  }

  /* Error */
  .error-box {
    background: #1a0a0a; border: 1px solid #5a1a1a;
    border-radius: 8px; padding: 16px; color: #e05c2a; font-size: 13px;
  }
`;

// ── Data constants ──────────────────────────────────────────────
const GAMES = {
  "ACC": {
    label: "Assetto Corsa Competizione",
    circuits: ["Monza","Spa-Francorchamps","Silverstone","Nürburgring","Barcelona","Zandvoort","Misano","Paul Ricard","Hungaroring","Zolder","Brands Hatch","Kyalami","Suzuka","Mount Panorama","Indianapolis","Laguna Seca","Oulton Park","Snetterton","Donington Park","Imola"],
    cars: ["Ferrari 296 GT3","Lamborghini Huracán GT3 Evo2","Porsche 992 GT3 R","Mercedes AMG GT3 Evo","BMW M4 GT3","McLaren 720S GT3 Evo","Audi R8 LMS GT3 Evo II","Honda NSX GT3 Evo","Bentley Continental GT3","Nissan GT-R Nismo GT3"],
    fuelPerLap: { min: 2.2, max: 3.5 },
    avgLapMin: 1.5, avgLapMax: 2.8,
  },
  "LMU": {
    label: "Le Mans Ultimate",
    circuits: ["Circuit de la Sarthe (Le Mans)","Spa-Francorchamps","Monza","Fuji","Bahrain","Lusail","Portimão","São Paulo","Imola","Road Atlanta"],
    cars: ["Ferrari 499P (Hypercar)","Toyota GR010 Hybrid (Hypercar)","Peugeot 9X8 (Hypercar)","Porsche 963 (Hypercar)","Cadillac V-Series.R (Hypercar)","Ferrari AF Corse 488 GTE (LMGTE)","Porsche 911 RSR (LMGTE)","Aston Martin Vantage AMR (LMGTE)","Oreca 07 Gibson (LMP2)","Alpine A470 Gibson (LMP2)"],
    fuelPerLap: { min: 3.0, max: 5.5 },
    avgLapMin: 2.0, avgLapMax: 4.5,
  },
};

const TIRE_COMPOUNDS = {
  "ACC": ["DHF (Dry Hard)","DM (Dry Medium)","DS (Dry Soft)","W (Wet)","I (Intermediate)"],
  "LMU": ["Slick Hard","Slick Medium","Slick Soft","Wet","Intermediate"],
};

// ── Main component ───────────────────────────────────────────────
export default function SimRacingStrategy() {
  const [game, setGame] = useState("ACC");
  const [circuit, setCircuit] = useState(GAMES["ACC"].circuits[0]);
  const [car, setCar] = useState(GAMES["ACC"].cars[0]);
  const [raceDuration, setRaceDuration] = useState(""); // minutes
  const [raceType, setRaceType] = useState("time"); // "time" | "laps"
  const [lapCount, setLapCount] = useState(30);
  const [startingTire, setStartingTire] = useState(TIRE_COMPOUNDS["ACC"][1]);
  const [weather, setWeather] = useState("dry");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // sync circuit/car/tire when game changes
  useEffect(() => {
    setCircuit(GAMES[game].circuits[0]);
    setCar(GAMES[game].cars[0]);
    setStartingTire(TIRE_COMPOUNDS[game][1]);
  }, [game]);

  // estimated laps for fuel bar
  const g = GAMES[game];
  const avgLapSec = ((g.avgLapMin + g.avgLapMax) / 2) * 60;
  const estLaps = raceType === "time"
    ? Math.ceil((raceDuration * 60) / avgLapSec)
    : lapCount;
  const estFuel = (estLaps * ((g.fuelPerLap.min + g.fuelPerLap.max) / 2)).toFixed(1);
  const maxFuelTank = 120;
  const fuelPct = Math.min((estFuel / maxFuelTank) * 100, 100);

  const analyze = async () => {
    setLoading(true);
    setResult(null);
    setError(null);

    const prompt = `You are an expert sim racing strategy engineer specializing in endurance and sprint racing.

Race Setup:
- Game: ${GAMES[game].label}
- Circuit: ${circuit}
- Car: ${car}
- Race format: ${raceType === "time" ? `${raceDuration} minutes` : `${lapCount} laps`}
- Starting tire compound: ${startingTire}
- Weather: ${weather}
- Estimated laps: ~${estLaps}

Please provide a complete race strategy in Korean (한국어). Structure your response as valid JSON with this exact shape:

{
  "summary": {
    "estLaps": number,
    "fuelNeeded": number,
    "fuelPerLap": number,
    "pitStops": number,
    "pitStopLaps": [number, ...],
    "recommendedTire": "string"
  },
  "pitPlan": [
    {
      "stopNumber": 1,
      "lap": number,
      "actions": "string describing what to do at this stop (Korean)",
      "tireCompound": "string"
    }
  ],
  "fuelStrategy": "string (2-3 sentences in Korean about fuel management)",
  "tireStrategy": "string (2-3 sentences in Korean about tire strategy)",
  "weatherNotes": "string (1-2 sentences in Korean, or null if dry)",
  "tips": ["string tip in Korean", "string tip in Korean", "string tip in Korean"],
  "warnings": ["string warning in Korean if any, else empty array"]
}

Return ONLY the JSON, no markdown, no preamble.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await res.json();
      const text = data.content?.map(b => b.text || "").join("") || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
    } catch (e) {
      setError("전략 분석 중 오류가 발생했어요. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{FONTS + css}</style>
      <div className="app">
        {/* Header */}
        <div className="header">
          <span className="header-flag">🏁</span>
          <div>
            <div className="header-title">Race Strategy Advisor</div>
            <div className="header-sub">심레이싱 레이스 전략 분석기</div>
          </div>
        </div>

        <div className="main">
          {/* ── Sidebar ── */}
          <div className="sidebar">

            {/* Game */}
            <div>
              <div className="section-label">게임 설정</div>
              <div className="field">
                <label>게임 선택</label>
                <select value={game} onChange={e => setGame(e.target.value)}>
                  {Object.entries(GAMES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Circuit */}
            <div className="field">
              <label>서킷</label>
              <select value={circuit} onChange={e => setCircuit(e.target.value)}>
                {GAMES[game].circuits.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>

            {/* Car */}
            <div className="field">
              <label>차량</label>
              <select value={car} onChange={e => setCar(e.target.value)}>
                {GAMES[game].cars.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>

            {/* Race format */}
            <div>
              <div className="section-label">레이스 설정</div>
              <div className="field" style={{marginBottom: 12}}>
                <label>레이스 방식</label>
                <select value={raceType} onChange={e => setRaceType(e.target.value)}>
                  <option value="time">시간제 (분)</option>
                  <option value="laps">랩 수</option>
                </select>
              </div>

              {raceType === "time" ? (
                <div className="field">
                  <label>레이스 시간 (분)</label>
                  <input type="number"
                    value={raceDuration}
                    onChange={e => setRaceDuration(e.target.value)}
                    placeholder="분 입력 (예: 60)" />
                  <div className="fuel-bar-label" style={{marginTop:6}}>예상 연료 ~{estFuel}L / 예상 {estLaps}랩</div>
                </div>
              ) : (
                <div className="field">
                  <label>랩 수</label>
                  <input type="number" min={1} max={500} step={1}
                    value={lapCount}
                    onChange={e => setLapCount(Math.max(1, Number(e.target.value)))}
                    placeholder="예: 30" />
                  <div className="fuel-bar-label" style={{marginTop:6}}>예상 연료 ~{estFuel}L</div>
                </div>
              )}
            </div>

            {/* Tire & Weather */}
            <div>
              <div className="section-label">타이어 & 날씨</div>
              <div className="field" style={{marginBottom: 12}}>
                <label>시작 타이어 컴파운드</label>
                <select value={startingTire} onChange={e => setStartingTire(e.target.value)}>
                  {TIRE_COMPOUNDS[game].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="field">
                <label>날씨 조건</label>
                <select value={weather} onChange={e => setWeather(e.target.value)}>
                  <option value="dry">☀️ 드라이</option>
                  <option value="mixed">⛅ 혼합 (변화 가능)</option>
                  <option value="wet">🌧️ 웨트</option>
                </select>
              </div>
            </div>

            <button className="btn-analyze" onClick={analyze} disabled={loading}>
              {loading ? "분석 중..." : "⚙ 전략 분석하기"}
            </button>
          </div>

          {/* ── Results ── */}
          <div className="results">
            {!result && !loading && !error && (
              <div className="empty">
                <div className="empty-icon">🏎</div>
                <div className="empty-text">설정 후 전략 분석을 눌러주세요</div>
              </div>
            )}

            {loading && (
              <div className="loading">
                <div className="spinner" />
                <div className="loading-text">전략 계산 중...</div>
              </div>
            )}

            {error && <div className="error-box">⚠️ {error}</div>}

            {result && (() => {
              const s = result.summary;
              return (
                <>
                  {/* Stat cards */}
                  <div>
                    <div className="section-label">핵심 수치</div>
                    <div className="cards-grid">
                      <div className="card">
                        <div className="card-icon">🏁</div>
                        <div className="card-value">{s.estLaps}</div>
                        <div className="card-label">예상 총 랩 수</div>
                      </div>
                      <div className="card">
                        <div className="card-icon">⛽</div>
                        <div className="card-value">{s.fuelNeeded}L</div>
                        <div className="card-label">총 필요 연료</div>
                      </div>
                      <div className="card">
                        <div className="card-icon">💧</div>
                        <div className="card-value">{s.fuelPerLap}L</div>
                        <div className="card-label">랩당 연료 소모</div>
                      </div>
                      <div className="card">
                        <div className="card-icon">🔧</div>
                        <div className="card-value">{s.pitStops}회</div>
                        <div className="card-label">피트 스탑 횟수</div>
                      </div>
                      <div className="card" style={{gridColumn: "span 2"}}>
                        <div className="card-icon">🛞</div>
                        <div className="card-value" style={{fontSize:15, marginTop:3}}>{s.recommendedTire}</div>
                        <div className="card-label">권장 타이어</div>
                      </div>
                    </div>
                  </div>

                  {/* Pit stop timeline */}
                  <div className="strategy-block">
                    <h3>🔧 피트 스탑 플랜</h3>
                    <div className="pit-timeline">
                      {result.pitPlan.map((stop, i) => (
                        <div key={i} className="pit-stop-row">
                          <div className="pit-dot-col">
                            <div className="pit-dot" />
                            {i < result.pitPlan.length - 1 && <div className="pit-line" />}
                          </div>
                          <div className="pit-content">
                            <div className="pit-lap">STOP {stop.stopNumber} — LAP {stop.lap}</div>
                            <div className="pit-desc">{stop.actions}</div>
                            <div style={{marginTop:5}}>
                              <span className="tag-ok">🛞 {stop.tireCompound}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Fuel strategy */}
                  <div className="strategy-block">
                    <h3>⛽ 연료 전략</h3>
                    <div className="strategy-text">{result.fuelStrategy}</div>
                  </div>

                  {/* Tire strategy */}
                  <div className="strategy-block">
                    <h3>🛞 타이어 전략</h3>
                    <div className="strategy-text">{result.tireStrategy}</div>
                  </div>

                  {/* Weather */}
                  {result.weatherNotes && (
                    <div className="strategy-block">
                      <h3>🌧️ 날씨 노트</h3>
                      <div className="strategy-text">{result.weatherNotes}</div>
                    </div>
                  )}

                  {/* Tips */}
                  {result.tips?.length > 0 && (
                    <div className="strategy-block">
                      <h3>💡 전략 팁</h3>
                      <div style={{display:"flex", flexDirection:"column", gap:10}}>
                        {result.tips.map((tip, i) => (
                          <div key={i} style={{display:"flex", gap:10, alignItems:"flex-start"}}>
                            <span style={{color:"#f5a623", fontFamily:"JetBrains Mono", fontSize:11, marginTop:2, flexShrink:0}}>0{i+1}</span>
                            <span className="strategy-text" style={{fontSize:13}}>{tip}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Warnings */}
                  {result.warnings?.length > 0 && (
                    <div className="strategy-block">
                      <h3>⚠️ 주의사항</h3>
                      <div style={{display:"flex", flexWrap:"wrap", gap:6}}>
                        {result.warnings.map((w, i) => (
                          <span key={i} className="tag-warn">⚠ {w}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    </>
  );
}
