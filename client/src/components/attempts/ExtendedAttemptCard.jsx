import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, ExternalLink, ArrowRight, BookOpen, AlertCircle, Lightbulb } from 'lucide-react';

export default function ExtendedAttemptCard({ attempt, problem, showFullActions = true }) {
  const [copied, setCopied] = useState(false);

  if (!attempt) return null;

  const probObj = (typeof attempt.problemId === 'object' && attempt.problemId !== null)
    ? attempt.problemId
    : (problem || {});

  const probTitle = probObj.title || (typeof attempt.problemId === 'string' ? attempt.problemId : 'Problem Attempt');
  const externalId = probObj.externalId || probObj.id || '';
  const patternName = (probObj.patterns && probObj.patterns[0]) || attempt.algorithm || 'Algorithmic Pattern';

  // Complexity formatting
  let timeComp = 'O(N)';
  let spaceComp = 'O(1)';
  if (typeof attempt.complexity === 'object' && attempt.complexity !== null) {
    timeComp = attempt.complexity.time || 'O(N)';
    spaceComp = attempt.complexity.space || 'O(1)';
  } else if (typeof attempt.complexity === 'string') {
    const parts = attempt.complexity.split(/[|,]/);
    if (parts[0]) timeComp = parts[0].trim();
    if (parts[1]) spaceComp = parts[1].trim();
  }

  // Mistakes formatting
  let mistakesText = 'None. Successfully identified and implemented the pattern.';
  if (Array.isArray(attempt.mistakes) && attempt.mistakes.length > 0) {
    mistakesText = attempt.mistakes.join('. ');
  } else if (typeof attempt.mistakes === 'string' && attempt.mistakes.trim()) {
    mistakesText = attempt.mistakes;
  }

  // Approach formatting
  const approachText = attempt.approach || probObj.learningObjectives?.[0] || 'Traversed elements and applied optimal algorithmic strategy.';

  // What I learned / Key insights
  const learnedItems = [];
  if (attempt.keyInsight) learnedItems.push(attempt.keyInsight);
  if (attempt.reflectionNote) learnedItems.push(attempt.reflectionNote);
  if (learnedItems.length === 0) {
    learnedItems.push(`Reinforced core ${patternName} invariants and boundary test cases.`);
  }

  const generateMarkdown = () => {
    return `### Problem: ${probTitle}${externalId ? ` (LeetCode ${externalId})` : ''}

**Pattern:**
${patternName}

**Approach:**
${approachText}

**Time Complexity:**
${timeComp}

**Space Complexity:**
${spaceComp}

**Mistake I made:**
${mistakesText}

**What I learned:**
${learnedItems.map(item => `- ${item}`).join('\n')}
`;
  };

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(generateMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const attemptId = attempt._id || attempt.id;
  const problemId = probObj._id || probObj.id || attempt.problemId;

  return (
    <div
      className="card"
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        background: 'var(--surface)',
        padding: '24px',
        marginBottom: '20px',
        boxShadow: 'var(--shadow-sm)',
        transition: 'all 0.2s ease'
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '18px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent)' }}>
              Engineering Notebook Entry
            </span>
            {attempt.outcome && (
              <span className={`badge ${attempt.outcome.toLowerCase().includes('solved') ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '11px' }}>
                {attempt.outcome}
              </span>
            )}
            {attempt.confidence && (
              <span className="badge badge-neutral" style={{ fontSize: '11px' }}>
                {attempt.confidence} / 5 ⭐
              </span>
            )}
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
            Problem: {probTitle} {externalId ? `(LeetCode ${externalId})` : ''}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleCopy}
            title="Copy as Markdown Note"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
          >
            {copied ? (
              <>
                <Check size={14} style={{ color: '#10b981' }} /> Copied!
              </>
            ) : (
              <>
                <Copy size={14} /> Copy Note
              </>
            )}
          </button>
          {showFullActions && attemptId && (
            <Link to={`/attempts/${attemptId}`} className="btn btn-tertiary btn-sm" style={{ fontSize: '12px' }}>
              Full Details <ArrowRight size={13} />
            </Link>
          )}
        </div>
      </div>

      {/* Pattern Row */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
          Pattern:
        </div>
        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--accent)' }}>
          {patternName}
        </div>
      </div>

      {/* Approach Row */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
          Approach:
        </div>
        <div style={{ fontSize: '13.5px', color: 'var(--text)', lineHeight: 1.65, whiteSpace: 'pre-line', background: 'var(--surface-2)', padding: '12px 14px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
          {approachText}
        </div>
      </div>

      {/* Complexity Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div style={{ background: 'var(--surface-2)', padding: '12px 14px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
            Time Complexity:
          </div>
          <div style={{ fontSize: '14.5px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>
            {timeComp}
          </div>
        </div>

        <div style={{ background: 'var(--surface-2)', padding: '12px 14px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
            Space Complexity:
          </div>
          <div style={{ fontSize: '14.5px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>
            {spaceComp}
          </div>
        </div>
      </div>

      {/* Mistake I made */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
          Mistake I made:
        </div>
        <div style={{
          fontSize: '13.5px',
          color: 'var(--text)',
          lineHeight: 1.6,
          background: mistakesText.toLowerCase().includes('none') ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
          border: `1px solid ${mistakesText.toLowerCase().includes('none') ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
          padding: '12px 14px',
          borderRadius: 'var(--r-sm)'
        }}>
          {mistakesText}
        </div>
      </div>

      {/* What I learned */}
      <div>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
          What I learned:
        </div>
        <div style={{
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(99, 102, 241, 0.06) 100%)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          padding: '14px 16px',
          borderRadius: 'var(--r-sm)',
          fontSize: '13.5px',
          color: 'var(--text)',
          lineHeight: 1.65
        }}>
          <ul style={{ margin: 0, paddingLeft: '18px' }}>
            {learnedItems.map((item, idx) => (
              <li key={idx} style={{ marginBottom: idx < learnedItems.length - 1 ? '6px' : 0 }}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer solve button */}
      {problemId && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          <Link to={`/problems/${problemId}`} className="btn btn-primary btn-sm">
            Solve Problem Again <ArrowRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
