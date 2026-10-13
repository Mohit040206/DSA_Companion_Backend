import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { attemptAPI, problemAPI, aiAPI } from '../services/api';
import AIEvaluationCard from '../components/ai/AIEvaluationCard';
import { useToast } from '../components/common/Toast';
import {
  ChevronLeft,
  ArrowRight,
  Lightbulb,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Sparkles,
  Eye,
  EyeOff,
  Copy,
  BookOpen,
  Code2,
  Check
} from 'lucide-react';

export default function AttemptDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [attempt, setAttempt] = useState(null);
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadAttempt = async () => {
    try {
      const att = await attemptAPI.getById(id);
      if (att) {
        setAttempt(att);
        if (typeof att.problemId === 'object' && att.problemId !== null) {
          setProblem(att.problemId);
        } else if (att.problemId) {
          try {
            const prob = await problemAPI.getById(att.problemId);
            setProblem(prob);
          } catch (_) { /* ignore problem fetch error */ }
        }
      }
    } catch (err) {
      setAttempt(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttempt();
  }, [id]);

  const handleReevaluate = async (attId) => {
    try {
      await aiAPI.evaluateAttempt(attId);
      showToast('AI Evaluation completed!', 'success');
      await loadAttempt();
    } catch (err) {
      showToast('AI Evaluation failed', 'error');
    }
  };

  const handleRetry = (att, retryFocus) => {
    const pId = att?.problemId?._id || att?.problemId;
    showToast(`Retry attempt started — focus on: ${retryFocus || 'fixing identified issue'}`, 'info');
    navigate(`/problems/${pId}?retryOf=${att._id}`);
  };

  const handleCopyCode = () => {
    if (!attempt?.code) return;
    navigator.clipboard.writeText(attempt.code);
    setCopied(true);
    showToast('Code copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const deriveAlgorithmSteps = (att, prob) => {
    if (Array.isArray(att?.algorithmSteps) && att.algorithmSteps.length > 0) {
      return att.algorithmSteps;
    }
    if (Array.isArray(att?.aiEvaluation?.algorithmSteps) && att.aiEvaluation.algorithmSteps.length > 0) {
      return att.aiEvaluation.algorithmSteps;
    }

    const pTitle = prob?.title || att?.problemId?.title || '';
    const approach = (att?.approach || '').toLowerCase();
    const pattern = (prob?.patterns?.[0] || att?.problemId?.patterns?.[0] || 'HashMap').toLowerCase();

    if (pTitle.toLowerCase().includes('top k frequent')) {
      return [
        "Frequency Mapping: Scan the input array and store the count of each distinct number in a hash table (Map<Integer, Integer> in Java).",
        "Grouping by Frequency: Group numbers by their frequency, using either a frequency-indexed bucket list (Bucket Sort for O(N)) or a Min-Heap of size k (O(N log k)).",
        "Extract Top Elements: Retrieve the top k elements with highest counts from the structure into the output array."
      ];
    }

    if (pTitle.toLowerCase().includes('group anagrams')) {
      return [
        "Canonical Key Generation: For each string, generate an invariant key by either sorting its characters or constructing a 26-element character count tuple.",
        "HashMap Bucketing: Map the canonical key to a list of strings in Map<String, List<String>>.",
        "Result Aggregation: Return all values from the hash map as grouped lists."
      ];
    }

    if (pTitle.toLowerCase().includes('valid anagram')) {
      return [
        "Length Validation: If string lengths differ, return false immediately.",
        "Frequency Counter: Increment frequency for each char in first string and decrement for second string using a fixed 26-int array.",
        "Zero Check: Confirm all 26 character slots are exactly 0."
      ];
    }

    if (pTitle.toLowerCase().includes('two sum')) {
      return [
        "Map Storage: Initialize an empty hash map storing number-to-index pairs.",
        "Complement Check: For each element num at index i, compute complement = target - num.",
        "Lookup or Store: If complement exists in map, return [map.get(complement), i]. Otherwise, store map.put(num, i)."
      ];
    }

    if (pattern.includes('hash') || approach.includes('hash')) {
      return [
        "State Mapping: Initialize a hash map or set to record frequencies or seen values in O(1) time.",
        "Single-Pass Processing: Iterate through elements while updating state or looking up precomputed targets.",
        "Result Output: Extract the target indices, subarray boundaries, or grouped output."
      ];
    }

    if (pattern.includes('pointer')) {
      return [
        "Boundary Pointers: Initialize left at 0 and right at the end of the sorted array.",
        "Condition Compression: Check criteria at current pointers and advance or retreat boundaries accordingly.",
        "Termination: Finish when pointers cross or target criterion is reached in O(N) time and O(1) space."
      ];
    }

    return [
      `Pattern Recognition: Identify that the problem reduces to ${att?.approach || 'the core pattern'}.`,
      `Invariant Preservation: Execute ${att?.algorithm || 'the target algorithmic technique'} without redundant operations.`,
      "Edge-Case Handling: Check empty inputs, single element boundaries, and duplicate values."
    ];
  };

  if (loading || !attempt) {
    return (
      <AppShell title="Attempt Journal" crumb="Attempts">
        <div className="state-block">
          <div className="skeleton skeleton-card" style={{ height: '200px' }} />
        </div>
      </AppShell>
    );
  }

  const probTitle = problem?.title || (typeof attempt.problemId === 'object' ? attempt.problemId?.title : 'Problem');
  const probId = problem?._id || (typeof attempt.problemId === 'object' ? attempt.problemId?._id : attempt.problemId);
  const probDiff = problem?.difficulty || attempt.problemId?.difficulty || 'Medium';
  const probPatterns = problem?.patterns || attempt.problemId?.patterns || ['General'];
  const steps = deriveAlgorithmSteps(attempt, problem);

  return (
    <AppShell title={`Attempt #${attempt.attemptNumber || ''}`} crumb="Attempts">
      <div className="journal-shell enter">
        {/* Detail Header */}
        <div className="detail-header">
          <Link to="/attempts" className="breadcrumb-link">
            <ChevronLeft size={16} /> Back to All Attempt Logs
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
            <h1 style={{ margin: 0 }}>
              <Link to={`/problems/${probId}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                {probTitle}
              </Link>
            </h1>
            <span className={`badge badge-${probDiff === 'Easy' ? 'success' : probDiff === 'Hard' ? 'danger' : 'warning'}`}>
              {probDiff}
            </span>
            {probPatterns.map(p => (
              <span key={p} className="badge badge-accent">
                {p}
              </span>
            ))}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Logged on {attempt.date || (attempt.createdAt ? new Date(attempt.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent')}
          </div>
        </div>

        {/* Journal Meta Performance Strip */}
        <div className="journal-meta-strip">
          <div className="jm">
            <div className="label">OUTCOME</div>
            <div className="val" style={{ color: attempt.outcome === 'Solved' || attempt.outcome === 'SolvedClean' ? 'var(--success)' : 'var(--warning)' }}>
              {attempt.outcome || 'Solved'}
            </div>
          </div>
          <div className="jm">
            <div className="label">CONFIDENCE</div>
            <div className="val">{attempt.confidence || 3} / 5 ⭐</div>
          </div>
          <div className="jm">
            <div className="label">DURATION</div>
            <div className="val">{attempt.durationMin || 20} mins</div>
          </div>
          <div className="jm">
            <div className="label">HINTS USED</div>
            <div className="val">{attempt.hintsUsed || attempt.hints || 0} hint(s)</div>
          </div>
          {attempt.language && (
            <div className="jm">
              <div className="label">LANGUAGE</div>
              <div className="val" style={{ color: 'var(--accent)' }}>{attempt.language}</div>
            </div>
          )}
        </div>

        {/* AI Evaluation Card */}
        <AIEvaluationCard
          evaluation={attempt.aiEvaluation}
          attempt={attempt}
          onRetry={handleRetry}
          onReevaluate={handleReevaluate}
        />

        {/* Step-by-Step Algorithmic Solving Guidance (Concept & Algorithm First) */}
        <div className="card" style={{ padding: '20px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14.5px', fontWeight: 700 }}>
              <BookOpen size={17} style={{ color: 'var(--accent)' }} /> Algorithmic Approach & Solving Steps
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <span className="badge badge-neutral" style={{ fontWeight: 600 }}>
                {attempt.approach || 'Optimized Pattern Approach'}
              </span>
              {attempt.algorithm && (
                <span className="badge badge-accent">
                  {attempt.algorithm}
                </span>
              )}
            </div>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Review the logical steps to reconstruct and master the problem without looking directly at code syntax.
          </p>

          {/* Numbered Algorithm Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
            {steps.map((step, sIdx) => (
              <div
                key={sIdx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '12px 14px',
                  background: 'var(--surface)',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border)',
                  fontSize: '13px',
                  lineHeight: '1.55'
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '11.5px',
                    flexShrink: 0,
                    marginTop: '1px'
                  }}
                >
                  {sIdx + 1}
                </div>
                <div style={{ color: 'var(--text)' }}>
                  {step}
                </div>
              </div>
            ))}
          </div>

          {/* Key Insight */}
          {attempt.keyInsight && (
            <div
              style={{
                padding: '12px 14px',
                background: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: 'var(--r-sm)',
                marginBottom: '12px',
                fontSize: '13px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#38bdf8', marginBottom: '4px' }}>
                <Lightbulb size={15} /> Key Insight (The Aha Moment)
              </div>
              <div style={{ color: 'var(--text)' }}>
                {attempt.keyInsight}
              </div>
            </div>
          )}

          {/* Mistakes & Edge Cases */}
          {attempt.mistakes && Array.isArray(attempt.mistakes) && attempt.mistakes.length > 0 && (
            <div
              style={{
                padding: '12px 14px',
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 'var(--r-sm)',
                marginBottom: '12px',
                fontSize: '13px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: 'var(--danger)', marginBottom: '4px' }}>
                <AlertOctagon size={15} /> Mistakes & Edge Cases Caught
              </div>
              <div style={{ color: 'var(--text)' }}>
                {attempt.mistakes.join(', ')}
              </div>
            </div>
          )}

          {/* Complexity Breakdown */}
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', fontSize: '12.5px', color: 'var(--text-secondary)', paddingTop: '6px' }}>
            <span><strong>Time Complexity:</strong> {attempt.complexity?.time || 'O(N)'}</span>
            <span>•</span>
            <span><strong>Space Complexity:</strong> {attempt.complexity?.space || 'O(N)'}</span>
          </div>
        </div>

        {/* Submitted Code Section with Progressive Spoiler Warning */}
        {attempt.code && (
          <div className="card" style={{ padding: '18px 20px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', marginBottom: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <AlertOctagon size={18} style={{ color: '#F0A63A', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text)' }}>
                    Submitted Solution Code ({attempt.language || 'Implementation'})
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Try implementing using the algorithmic steps above first! Revealing code directly bypasses mental retrieval.
                  </div>
                </div>
              </div>
              <button
                className={`btn btn-sm ${showCode ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => setShowCode(!showCode)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}
              >
                {showCode ? <EyeOff size={14} /> : <Eye size={14} />}
                {showCode ? 'Hide Code' : `Reveal Submitted Code (${attempt.language || 'Java'})`}
              </button>
            </div>

            {showCode && (
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span className="badge badge-neutral" style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                    {attempt.language || 'Java'}
                  </span>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={handleCopyCode}
                    style={{ fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    {copied ? <Check size={13} style={{ color: 'var(--success)' }} /> : <Copy size={13} />}
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>
                <pre
                  style={{
                    background: 'var(--surface-3, #0b0f17)',
                    color: '#e2e8f0',
                    padding: '16px',
                    borderRadius: 'var(--r-sm)',
                    fontSize: '13px',
                    lineHeight: '1.6',
                    overflowX: 'auto',
                    fontFamily: 'var(--font-mono, monospace)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <code>{attempt.code}</code>
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <Link to={`/problems/${probId}`} className="btn btn-primary">
            Solve Problem Again <ArrowRight size={15} />
          </Link>
          <Link to="/revisions" className="btn btn-secondary">
            View Revision Queue
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
