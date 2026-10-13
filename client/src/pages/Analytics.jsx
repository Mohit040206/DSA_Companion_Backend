import React, { useState, useEffect } from 'react';
import AppShell from '../components/layout/AppShell';
import {
  TrendingUp,
  Zap,
  AlertTriangle,
  BarChart2,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Anchor,
  Compass,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { analyticsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Analytics() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [telemetry, setTelemetry] = useState(null);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const data = await analyticsAPI.getTelemetry();
        setTelemetry(data);
      } catch (err) {
        console.error('Failed to load analytics telemetry:', err);
        setTelemetry(null);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  // Telemetry strictly delivered from backend MongoDB analytics service
  const totalAttempts = telemetry?.totalAttempts || 0;
  const avgConfidence = telemetry?.avgConfidence || '0.0';
  const hintReliancePct = telemetry?.autonomyPct ?? 0;
  const activePatternsCount = telemetry?.activePatternsCount || 0;
  const revisionsQueued = telemetry?.revisionsQueued || 0;

  const outcomeData = telemetry?.outcomeData || [
    { label: 'Solved Clean', count: 0, color: '#35B779', pct: 0 },
    { label: 'Solved with Hints', count: 0, color: '#38bdf8', pct: 0 },
    { label: 'External Help', count: 0, color: '#F0A63A', pct: 0 },
    { label: 'Could Not Solve', count: 0, color: '#E0646B', pct: 0 },
  ];

  const strongPatterns = telemetry?.strongPatterns || [];
  const weakPatterns = telemetry?.weakPatterns || [];

  const weeklyVelocity = telemetry?.weeklyVelocity || [
    { week: 'Wk 1', solved: 0, revisions: 0 },
    { week: 'Wk 2', solved: 0, revisions: 0 },
    { week: 'Wk 3', solved: 0, revisions: 0 },
    { week: 'Wk 4', solved: 0, revisions: 0 },
    { week: 'Wk 5', solved: 0, revisions: 0 },
  ];

  const maxWeekly = Math.max(
    ...weeklyVelocity.map(w => Math.max(w.solved || 0, w.revisions || 0)),
    1
  );

  const landmarkCallouts = telemetry?.landmarkCallouts || [];
  const ebbinghausNodes = telemetry?.ebbinghausNodes || [];
  const urgentAlert = telemetry?.urgentAlert || null;

  return (
    <AppShell title="Analytics & Progress" crumb="Prepare">
      <div className="enter">
        <div className="page-intro" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Analytics & Progress Telemetry</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0 }}>
                Data-driven learning trajectory, Ebbinghaus memory decay predictor, and pattern mastery telemetry.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="badge badge-accent" style={{ padding: '6px 12px', fontSize: 12 }}>
                <Clock size={12} style={{ marginRight: 4 }} /> Active 30-Day Window
              </span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div className="pulse-dot" style={{ margin: '0 auto 12px' }} />
            <p style={{ color: 'var(--text-muted)' }}>Calculating your learning metrics & telemetry...</p>
          </div>
        ) : totalAttempts === 0 ? (
          /* Empty State for other users with 0 attempts — No dummy data shown */
          <div className="card" style={{ textAlign: 'center', padding: '64px 24px', maxWidth: 600, margin: '40px auto' }}>
            <div style={{ fontSize: 44, marginBottom: 16 }}>📊</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>No Attempt Records Found</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.6, maxWidth: 440, margin: '0 auto 24px' }}>
              Your personal learning telemetry, confidence trends, pattern strengths, and memory decay predictors will automatically generate as you solve problems.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <Link to="/problems" className="btn btn-primary">
                <BookOpen size={16} /> Start Solving Problems
              </Link>
              <Link to="/import-records" className="btn btn-secondary">
                <BarChart2 size={16} /> Import Past Records
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* 1. TOP KPI ROW (3 High-Density Cards) */}
            <div className="analytics-grid-top">
              {/* Card 1: Confidence Trajectory */}
              <div className="analytics-kpi-card">
                <div>
                  <div className="analytics-kpi-title">Confidence Trajectory</div>
                  <div className="analytics-kpi-sub">Average rating in recent sessions</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                    <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)', fontFamily: 'var(--font-mono)' }}>
                      {avgConfidence} ⭐
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>across attempts</span>
                  </div>
                </div>

                {/* Sparkline Glow Chart */}
                <div style={{ marginTop: 14, position: 'relative' }}>
                  <svg viewBox="0 0 240 50" style={{ width: '100%', height: 46, overflow: 'visible' }}>
                    <defs>
                      <linearGradient id="sparklineGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0,38 Q 30,35 60,30 T 120,24 T 180,14 T 240,8 L 240,50 L 0,50 Z"
                      fill="url(#sparklineGrad)"
                    />
                    <path
                      d="M 0,38 Q 30,35 60,30 T 120,24 T 180,14 T 240,8"
                      fill="none"
                      stroke="#c084fc"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="240" cy="8" r="4" fill="#a855f7" stroke="#fff" strokeWidth="1.5" />
                  </svg>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    <span>Last 10 sessions</span>
                    <span>10 days</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Hint Reliance */}
              <div className="analytics-kpi-card">
                <div>
                  <div className="analytics-kpi-title">Hint Reliance</div>
                  <div className="analytics-kpi-sub">Autonomous problem-solving ratio</div>
                  <p style={{ fontSize: 13.5, color: 'var(--text)', margin: '8px 0 16px', lineHeight: 1.5 }}>
                    You solved <strong style={{ color: 'var(--accent)' }}>{hintReliancePct}%</strong> without hints during first pass.
                  </p>
                </div>

                <div>
                  <div className="analytics-progress-bar">
                    <div className="analytics-progress-fill" style={{ width: `${hintReliancePct}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                    <span>Clean Autonomy: {hintReliancePct}%</span>
                    <span>Hints Used: {100 - hintReliancePct}%</span>
                  </div>
                </div>
              </div>

              {/* Card 3: Total Volume & Patterns (Radial Rings) */}
              <div className="analytics-kpi-card">
                <div>
                  <div className="analytics-kpi-title">Total Volume & Patterns</div>
                  <div className="analytics-kpi-sub">Cumulative bank coverage</div>
                </div>

                <div className="analytics-radial-wrap" style={{ marginTop: 6 }}>
                  {/* Triple Concentric SVG Rings */}
                  <div style={{ width: 68, height: 68, flexShrink: 0 }}>
                    <svg viewBox="0 0 70 70" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                      {/* Outer Ring: Attempts */}
                      <circle cx="35" cy="35" r="28" fill="none" stroke="var(--border)" strokeWidth="4.5" />
                      <circle
                        cx="35" cy="35" r="28" fill="none"
                        stroke="#5B6CFF" strokeWidth="4.5"
                        strokeDasharray="175"
                        strokeDashoffset={Math.max(0, 175 - (totalAttempts / 30) * 175)}
                        strokeLinecap="round"
                      />
                      {/* Middle Ring: Patterns */}
                      <circle cx="35" cy="35" r="20" fill="none" stroke="var(--border)" strokeWidth="4.5" />
                      <circle
                        cx="35" cy="35" r="20" fill="none"
                        stroke="#06b6d4" strokeWidth="4.5"
                        strokeDasharray="125"
                        strokeDashoffset={Math.max(0, 125 - (activePatternsCount / 10) * 125)}
                        strokeLinecap="round"
                      />
                      {/* Inner Ring: Revisions */}
                      <circle cx="35" cy="35" r="12" fill="none" stroke="var(--border)" strokeWidth="4.5" />
                      <circle
                        cx="35" cy="35" r="12" fill="none"
                        stroke="#F0A63A" strokeWidth="4.5"
                        strokeDasharray="75"
                        strokeDashoffset={Math.max(0, 75 - (revisionsQueued / 5) * 75)}
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  {/* Ring Stats Legend */}
                  <div className="analytics-radial-stats">
                    <div className="analytics-radial-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: '#5B6CFF' }} />
                        <span>Total Attempts</span>
                      </div>
                      <strong>{totalAttempts}</strong>
                    </div>
                    <div className="analytics-radial-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: '#06b6d4' }} />
                        <span>Active Patterns</span>
                      </div>
                      <strong>{activePatternsCount}</strong>
                    </div>
                    <div className="analytics-radial-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: '#F0A63A' }} />
                        <span>Revisions Queued</span>
                      </div>
                      <strong>{revisionsQueued}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. MIDDLE ROW: CONFIDENCE TREND OVER TIME & OUTCOME DISTRIBUTION / PATTERN STRENGTHS */}
            <div className="analytics-grid-mid">
              {/* Card 4 (Left): Confidence Trend Over Time */}
              <div className="chart-panel-card">
                <div className="chart-panel-head">
                  <div>
                    <h3>Confidence Trend Over Time</h3>
                    <p>Average confidence rating (1-5 ⭐) across recent attempts</p>
                  </div>
                </div>

                {/* SVG Curve with Pinned Landmark Nodes */}
                <div style={{ position: 'relative', width: '100%', height: 230, marginTop: 10 }}>
                  <svg viewBox="0 0 540 220" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                    <defs>
                      <linearGradient id="curveFillGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
                        <stop offset="70%" stopColor="#a855f7" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="curveStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#a855f7" />
                        <stop offset="50%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>

                    {/* Subtle Horizontal Grid Guidelines */}
                    <line x1="20" y1="40" x2="520" y2="40" stroke="var(--border)" strokeDasharray="3 3" opacity="0.6" />
                    <line x1="20" y1="90" x2="520" y2="90" stroke="var(--border)" strokeDasharray="3 3" opacity="0.6" />
                    <line x1="20" y1="140" x2="520" y2="140" stroke="var(--border)" strokeDasharray="3 3" opacity="0.6" />
                    <line x1="20" y1="190" x2="520" y2="190" stroke="var(--border)" strokeDasharray="3 3" opacity="0.6" />

                    {/* Shaded Area Under Curve */}
                    <path
                      d="M 20,150 C 70,165 90,88 150,95 C 210,102 240,155 300,140 C 360,125 390,70 450,65 C 480,62 500,60 520,60 L 520,200 L 20,200 Z"
                      fill="url(#curveFillGrad)"
                    />

                    {/* Glowing Stroke Curve */}
                    <path
                      d="M 20,150 C 70,165 90,88 150,95 C 210,102 240,155 300,140 C 360,125 390,70 450,65 C 480,62 500,60 520,60"
                      fill="none"
                      stroke="url(#curveStrokeGrad)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />

                    {/* Nodes along curve */}
                    <circle cx="75" cy="115" r="5" fill="#38bdf8" stroke="#fff" strokeWidth="2" />
                    <circle cx="175" cy="98" r="5" fill="#a855f7" stroke="#fff" strokeWidth="2" />
                    <circle cx="340" cy="132" r="5" fill="#38bdf8" stroke="#fff" strokeWidth="2" />
                    <circle cx="450" cy="65" r="5" fill="#06b6d4" stroke="#fff" strokeWidth="2" />

                    {/* Pinned Landmark Callout Badges */}
                    {landmarkCallouts.map((callout, cIdx) => (
                      <g key={cIdx} transform={`translate(${callout.x}, ${callout.y})`}>
                        <rect width="105" height="38" rx="6" fill="var(--surface-card)" stroke={callout.color} strokeWidth="1" filter="drop-shadow(0 2px 6px rgba(0,0,0,0.15))" />
                        <text x="52" y="16" fill="var(--text)" fontSize="10.5" fontWeight="700" textAnchor="middle">
                          {callout.title.length > 13 ? callout.title.substring(0, 12) + '…' : callout.title}
                        </text>
                        <text x="52" y="29" fill={callout.color} fontSize="9.5" fontWeight="600" textAnchor="middle">{callout.status} • {callout.rating}</text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Timeline Strip (Wk 1 to Wk 8 flags) */}
                <div className="timeline-strip-container">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Attempts & Revision Flagged
                    </span>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      🔵 Clean Pass • 🟣 Hints Used • ⚠️ Revision Flagged
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', height: 28, background: 'var(--surface-2)', borderRadius: 'var(--r-md)', padding: '0 16px' }}>
                    {['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6', 'Wk 7', 'Wk 8'].map((wk, idx) => (
                      <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                        <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: idx % 2 === 0 ? '#38bdf8' : '#a855f7' }} />
                          {idx === 2 || idx === 6 ? (
                            <span style={{ fontSize: 9, color: '#F0A63A' }}>⚠️</span>
                          ) : null}
                        </div>
                        <span style={{ fontSize: 9.5, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{wk}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card 5 (Right): Outcome Distribution & Pattern Strengths */}
              <div className="chart-panel-card">
                <div className="chart-panel-head">
                  <div>
                    <h3>Outcome & Pattern Mastery</h3>
                    <p>Performance breakdown & pattern strength trees</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 20, alignItems: 'center' }}>
                  {/* Left: Donut Chart */}
                  <div style={{ textAlign: 'center', position: 'relative' }}>
                    <div style={{ width: 120, height: 120, margin: '0 auto' }}>
                      <svg viewBox="0 0 42 42" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                        <circle cx="21" cy="21" r="15.91549430918954" fill="none" stroke="#35B779" strokeWidth="6" strokeDasharray={`${outcomeData[0].pct} ${100 - outcomeData[0].pct}`} strokeDashoffset="0" />
                        <circle cx="21" cy="21" r="15.91549430918954" fill="none" stroke="#38bdf8" strokeWidth="6" strokeDasharray={`${outcomeData[1].pct} ${100 - outcomeData[1].pct}`} strokeDashoffset={`-${outcomeData[0].pct}`} />
                        <circle cx="21" cy="21" r="15.91549430918954" fill="none" stroke="#F0A63A" strokeWidth="6" strokeDasharray={`${outcomeData[2].pct} ${100 - outcomeData[2].pct}`} strokeDashoffset={`-${outcomeData[0].pct + outcomeData[1].pct}`} />
                        <circle cx="21" cy="21" r="15.91549430918954" fill="none" stroke="#E0646B" strokeWidth="6" strokeDasharray={`${outcomeData[3].pct} ${100 - outcomeData[3].pct}`} strokeDashoffset={`-${outcomeData[0].pct + outcomeData[1].pct + outcomeData[2].pct}`} />
                      </svg>
                      {/* Center Label */}
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>{totalAttempts}</span>
                        <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Attempts</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Pattern Hierarchy Branches & Progress Rings */}
                  <div className="pattern-tree-wrap">
                    {/* Strong Branch */}
                    <div className="pattern-branch-group">
                      <div className="pattern-branch-label" style={{ color: '#35B779' }}>
                        ● Strong Mastery (≥70%)
                      </div>
                      {strongPatterns.length > 0 ? (
                        strongPatterns.map((pat, idx) => {
                          const offset = Math.max(0, 50 - (pat.pct / 100) * 50);
                          return (
                            <div key={idx} className="pattern-node-pill">
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 13 }}>{pat.icon || '🧩'}</span>
                                <strong>{pat.name}</strong>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{pat.solved}/{pat.total}</span>
                                <svg width="18" height="18" viewBox="0 0 20 20" style={{ transform: 'rotate(-90deg)' }}>
                                  <circle cx="10" cy="10" r="8" fill="none" stroke="var(--border)" strokeWidth="2.5" />
                                  <circle cx="10" cy="10" r="8" fill="none" stroke="#35B779" strokeWidth="2.5" strokeDasharray="50" strokeDashoffset={offset} />
                                </svg>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '6px 10px', fontStyle: 'italic' }}>
                          No strong patterns recorded yet
                        </div>
                      )}
                    </div>

                    {/* Weak / In Revision Branch */}
                    <div className="pattern-branch-group">
                      <div className="pattern-branch-label" style={{ color: '#F0A63A' }}>
                        ▲ In Revision / Needs Focus (&lt;70%)
                      </div>
                      {weakPatterns.length > 0 ? (
                        weakPatterns.map((pat, idx) => {
                          const offset = Math.max(0, 50 - (pat.pct / 100) * 50);
                          return (
                            <div key={idx} className="pattern-node-pill">
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 13 }}>{pat.icon || '∑'}</span>
                                <strong>{pat.name}</strong>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{pat.solved}/{pat.total}</span>
                                <svg width="18" height="18" viewBox="0 0 20 20" style={{ transform: 'rotate(-90deg)' }}>
                                  <circle cx="10" cy="10" r="8" fill="none" stroke="var(--border)" strokeWidth="2.5" />
                                  <circle cx="10" cy="10" r="8" fill="none" stroke="#F0A63A" strokeWidth="2.5" strokeDasharray="50" strokeDashoffset={offset} />
                                </svg>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '6px 10px', fontStyle: 'italic' }}>
                          No patterns currently flagged for revision
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Outcome Breakdown Legend */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  {outcomeData.map((item, idx) => (
                    <div key={idx} style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: item.color }} />
                        <span>{item.label}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>
                        {item.count} <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>({item.pct}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. BOTTOM ROW: WEEKLY SOLVED & REVISION VELOCITY + SPACED REPETITION MEMORY ENGINE */}
            <div className="analytics-grid-bottom">
              {/* Card 6 (Left): Weekly Solved & Revision Velocity */}
              <div className="chart-panel-card">
                <div className="chart-panel-head">
                  <div>
                    <h3>Weekly Solved & Revision Velocity</h3>
                    <p>Weekly Metrics to return rate and actual mastery</p>
                  </div>
                  {/* Legend */}
                  <div style={{ display: 'flex', gap: 14, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: 'linear-gradient(135deg, #06b6d4, #3b82f6)' }} />
                      <span style={{ fontWeight: 600 }}>Problems Solved</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: 'linear-gradient(135deg, #8b5cf6, #ec4899)' }} />
                      <span style={{ fontWeight: 600 }}>Revisions Attempted</span>
                    </div>
                  </div>
                </div>

                {/* Grouped Dual Bar Chart */}
                <div style={{ height: 180, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '10px 10px 0', borderBottom: '1px solid var(--border)' }}>
                  {weeklyVelocity.map((w, idx) => {
                    const solvedVal = w.solved || 0;
                    const revVal = w.revisions || 0;
                    const solvedHeight = Math.max(8, (solvedVal / maxWeekly) * 140);
                    const revHeight = Math.max(6, (revVal / maxWeekly) * 140);

                    return (
                      <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                          {/* Solved Bar */}
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#38bdf8', marginBottom: 4 }}>{solvedVal}</span>
                            <div
                              style={{
                                width: 22,
                                height: `${solvedHeight}px`,
                                borderRadius: '4px 4px 0 0',
                                background: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
                                boxShadow: '0 2px 8px rgba(56, 189, 248, 0.25)'
                              }}
                            />
                          </div>

                          {/* Revision Bar */}
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#c084fc', marginBottom: 4 }}>{revVal}</span>
                            <div
                              style={{
                                width: 22,
                                height: `${revHeight}px`,
                                borderRadius: '4px 4px 0 0',
                                background: 'linear-gradient(180deg, #c084fc 0%, #9333ea 100%)',
                                boxShadow: '0 2px 8px rgba(168, 85, 247, 0.25)'
                              }}
                            />
                          </div>
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginTop: 8 }}>
                          {w.week || `Wk ${idx + 1}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 7 (Right): Spaced Repetition Predictor & Memory Engine */}
              <div className="chart-panel-card">
                <div className="chart-panel-head">
                  <div>
                    <h3>Spaced Repetition Predictor & Memory Engine</h3>
                    <p>Spaced Repetition Timeline & Memory Decay Predictor</p>
                  </div>
                  <span className="badge badge-warning" style={{ fontSize: 11 }}>
                    <ShieldAlert size={12} style={{ marginRight: 4 }} /> Ebbinghaus Curve
                  </span>
                </div>

                {/* Forgetting Decay Curve SVG */}
                <div style={{ position: 'relative', width: '100%', height: 145 }}>
                  <svg viewBox="0 0 460 135" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                    <defs>
                      <linearGradient id="decayGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="55%" stopColor="#F0A63A" />
                        <stop offset="100%" stopColor="#E0646B" />
                      </linearGradient>
                    </defs>

                    {/* Alert Boundary Dashed Line */}
                    <line x1="20" y1="90" x2="440" y2="90" stroke="rgba(239, 68, 68, 0.5)" strokeDasharray="4 4" strokeWidth="1.5" />
                    <text x="440" y="85" fill="#E0646B" fontSize="9.5" fontWeight="700" textAnchor="end">Alert Boundary</text>

                    {/* Decay Curve */}
                    <path
                      d="M 20,25 Q 120,40 220,75 T 440,115"
                      fill="none"
                      stroke="url(#decayGrad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />

                    {/* Anchor / Recall Nodes from Telemetry */}
                    {ebbinghausNodes.map((node, nIdx) => (
                      <g key={nIdx}>
                        <circle cx={node.cx} cy={node.cy} r="5" fill={node.color} stroke="#fff" strokeWidth="1.5" />
                        <g transform={`translate(${node.cx - 48}, ${node.cy > 60 ? node.cy - 35 : node.cy + 12})`}>
                          <rect width="96" height="22" rx="4" fill="var(--surface-card)" stroke={node.color} strokeWidth="1" />
                          <text x="48" y="14" fill="var(--text)" fontSize="9" fontWeight="700" textAnchor="middle">
                            {node.title.length > 11 ? node.title.substring(0, 10) + '…' : node.title} ({node.retentionPct}%)
                          </text>
                        </g>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Review Needed Alert Box */}
                {urgentAlert ? (
                  <div className="memory-alert-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 16 }}>⚓</span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)' }}>
                            {urgentAlert.title}
                          </span>
                          <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 500 }}>• {urgentAlert.pattern}</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#E0646B', fontWeight: 600 }}>
                          Review Needed: {urgentAlert.reason === 'LowConfidence' ? 'Low Confidence Flag (Rating < 4 ⭐)' : 'Scheduled Revision'}
                        </div>
                      </div>
                    </div>
                    <Link to="/revisions" className="btn btn-secondary btn-sm" style={{ fontSize: 11, padding: '4px 10px', flexShrink: 0 }}>
                      Revise Now <ArrowUpRight size={12} />
                    </Link>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '10px 0', fontSize: 12.5, color: 'var(--success)' }}>
                    ✅ All spaced repetition reviews up to date! Memory retention optimal.
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
