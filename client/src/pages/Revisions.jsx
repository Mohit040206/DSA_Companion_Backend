import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { revisionAPI, problemAPI } from '../services/api';
import { useToast } from '../components/common/Toast';
import { RotateCcw, ArrowRight, CheckCircle2, Clock, X, AlertTriangle, Plus, Calendar } from 'lucide-react';

export default function Revisions() {
  const [revisions, setRevisions] = useState([]);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Manual revision form state
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const [selectedProblemId, setSelectedProblemId] = useState('');
  const [selectedReason, setSelectedReason] = useState('LowConfidence');
  const [focusNote, setFocusNote] = useState('');
  const [scheduledDate, setScheduledDate] = useState(tomorrowStr);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadRevisions = async () => {
    try {
      const [revs, probs] = await Promise.all([
        revisionAPI.getAll({ all: true }),
        problemAPI.getAll({ all: true })
      ]);
      const safeProbs = Array.isArray(probs) ? probs : (probs.problems || []);
      setRevisions(Array.isArray(revs) ? revs : []);
      setProblems(safeProbs);
      if (safeProbs.length > 0 && !selectedProblemId) {
        setSelectedProblemId(safeProbs[0]._id || safeProbs[0].id);
      }
    } catch (err) {
      showToast('Error loading revisions', 'error');
      setRevisions([]);
      setProblems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRevisions();
  }, []);

  const handleCreateManualRevision = async (e) => {
    e.preventDefault();
    if (!selectedProblemId) {
      showToast('Please select a problem to schedule', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await revisionAPI.create({
        problemId: selectedProblemId,
        reason: selectedReason,
        focus: focusNote.trim() || 'Reinforce problem pattern intuition & edge cases',
        scheduledFor: scheduledDate
      });

      showToast('Revision scheduled successfully!', 'success');
      setModalOpen(false);
      setFocusNote('');
      await loadRevisions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to schedule revision', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartRevision = async (rev) => {
    const pId = rev.problemId?._id || rev.problemId;
    const pTitle = typeof rev.problemId === 'object' ? rev.problemId?.title : 'question';
    try {
      await revisionAPI.start(rev.id || rev._id);
      showToast(`Started revision for ${pTitle}`, 'success');
      navigate(`/problems/${pId}`);
    } catch (err) {
      if (err.response?.status === 409) {
        navigate(`/problems/${pId}`);
      } else {
        showToast(err.response?.data?.message || 'Error starting revision', 'error');
      }
    }
  };

  const handleSkipRevision = async (revId) => {
    try {
      await revisionAPI.skip(revId);
      setRevisions(prev => prev.filter(r => r.id !== revId && r._id !== revId));
      showToast('Revision skipped / marked done', 'info');
    } catch (err) {
      showToast('Error skipping revision', 'error');
    }
  };

  if (loading) {
    return (
      <AppShell title="Spaced Repetition Queue" crumb="Prepare">
        <div className="state-block">
          <div className="skeleton skeleton-card" style={{ height: '200px' }} />
        </div>
      </AppShell>
    );
  }

  const safeRevisions = Array.isArray(revisions) ? revisions : [];
  const safeProblems = Array.isArray(problems) ? problems : [];

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000;

  // Filter pending revisions for active display
  const pendingRevs = safeRevisions.filter(r => !r.status || r.status === 'Pending' || ['overdue', 'today', 'upcoming', 'tomorrow'].includes(r.status));

  const enrichedRevs = pendingRevs.map(r => {
    const schedDate = r.scheduledFor ? new Date(r.scheduledFor) : (r.createdAt ? new Date(r.createdAt) : now);
    const schedTime = schedDate.getTime();
    let category = 'upcoming';
    let overdueDays = 0;

    if (r.status === 'overdue' || schedTime < startOfToday) {
      category = 'overdue';
      overdueDays = Math.max(1, Math.floor((startOfToday - schedTime) / (1000 * 60 * 60 * 24)));
    } else if (r.status === 'today' || (schedTime >= startOfToday && schedTime < endOfToday)) {
      category = 'today';
    } else {
      category = 'upcoming';
    }

    const formattedDate = schedDate.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: schedDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });

    return {
      ...r,
      category,
      overdueDays: r.overdueByDays || overdueDays,
      formattedDate
    };
  });

  const overdueList = enrichedRevs.filter(r => r.category === 'overdue');
  const todayList = enrichedRevs.filter(r => r.category === 'today');
  const upcomingList = enrichedRevs.filter(r => r.category === 'upcoming');

  const getProblemInfo = (rev) => {
    let title = 'Revision Question';
    let difficulty = 'Medium';
    let patterns = [];
    let id = rev.problemId?._id || rev.problemId;
    if (typeof rev.problemId === 'object' && rev.problemId !== null) {
      title = rev.problemId.title || title;
      difficulty = rev.problemId.difficulty || difficulty;
      patterns = rev.problemId.patterns || [];
    } else {
      const found = safeProblems.find(p => p._id === rev.problemId || p.id === rev.problemId);
      if (found) {
        title = found.title || title;
        difficulty = found.difficulty || difficulty;
        patterns = found.patterns || [];
        id = found._id || found.id;
      }
    }
    return { title, difficulty, patterns, id };
  };

  const formatReason = (reason) => {
    switch (reason) {
      case 'LowConfidence': return 'Low Confidence (< 4 Stars)';
      case 'HintsUsed': return 'Hints Were Used';
      case 'NeedToRevisit': return 'Needs Revisit';
      case 'CouldNotSolve': return 'Could Not Solve';
      case 'AIEvaluationRetry': return 'AI Evaluation Retry';
      case 'Manual': return 'Manual Spaced Repetition';
      default: return reason || 'Review Required';
    }
  };

  return (
    <AppShell title="Spaced Repetition Queue" crumb="Prepare">
      <div className="enter">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '24px' }}>
          <div className="page-intro" style={{ marginBottom: 0 }}>
            <h1>Revision Queue</h1>
            <p>Spaced repetition reinforces weak patterns before cold interview sessions.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Schedule Revision
          </button>
        </div>

        {/* Overdue Section */}
        {overdueList.length > 0 && (
          <div style={{ marginBottom: '28px' }}>
            <div className="section-head">
              <h2 style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <AlertTriangle size={18} /> Overdue Revisions ({overdueList.length})
              </h2>
            </div>
            {overdueList.map(rev => {
              const info = getProblemInfo(rev);
              return (
                <div key={rev.id || rev._id} className="revision-card">
                  <div className="rev-status-dot overdue" />
                  <div className="rev-body">
                    <div className="rev-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Link to={`/problems/${info.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {info.title}
                      </Link>
                      <span className={`badge badge-${info.difficulty === 'Easy' ? 'success' : info.difficulty === 'Hard' ? 'danger' : 'warning'}`}>
                        {info.difficulty}
                      </span>
                    </div>
                    <div className="rev-reason">
                      <strong>Reason:</strong> {formatReason(rev.reason)} • <strong>Focus:</strong> {rev.focus}
                    </div>
                    <div className="rev-meta-row">
                      <span className="badge badge-danger">Overdue by {rev.overdueDays} day{rev.overdueDays === 1 ? '' : 's'}</span>
                      <span className="badge badge-neutral">Scheduled: {rev.formattedDate}</span>
                      {info.patterns.length > 0 && (
                        <span className="badge badge-accent">{info.patterns.join(', ')}</span>
                      )}
                    </div>
                  </div>
                  <div className="rev-right">
                    <button className="btn btn-primary btn-sm" onClick={() => handleStartRevision(rev)}>
                      Solve Now <ArrowRight size={13} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleSkipRevision(rev.id || rev._id)} style={{ marginTop: '6px' }}>
                      Skip
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Today Section */}
        <div style={{ marginBottom: '28px' }}>
          <div className="section-head">
            <h2>Due Today ({todayList.length})</h2>
          </div>
          {todayList.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-secondary)', fontSize: '13.5px' }}>
              No revisions due today! Great job keeping your queue clean.
            </div>
          ) : (
            todayList.map(rev => {
              const info = getProblemInfo(rev);
              return (
                <div key={rev.id || rev._id} className="revision-card">
                  <div className="rev-status-dot" />
                  <div className="rev-body">
                    <div className="rev-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Link to={`/problems/${info.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {info.title}
                      </Link>
                      <span className={`badge badge-${info.difficulty === 'Easy' ? 'success' : info.difficulty === 'Hard' ? 'danger' : 'warning'}`}>
                        {info.difficulty}
                      </span>
                    </div>
                    <div className="rev-reason">
                      <strong>Reason:</strong> {formatReason(rev.reason)} • <strong>Focus:</strong> {rev.focus}
                    </div>
                    <div className="rev-meta-row">
                      <span className="badge badge-warning">Due Today</span>
                      <span className="badge badge-neutral">Scheduled: {rev.formattedDate}</span>
                      {info.patterns.length > 0 && (
                        <span className="badge badge-accent">{info.patterns.join(', ')}</span>
                      )}
                    </div>
                  </div>
                  <div className="rev-right">
                    <button className="btn btn-primary btn-sm" onClick={() => handleStartRevision(rev)}>
                      Start Revision <ArrowRight size={13} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleSkipRevision(rev.id || rev._id)} style={{ marginTop: '6px' }}>
                      Complete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Upcoming Section */}
        <div>
          <div className="section-head">
            <h2>Upcoming Schedule ({upcomingList.length})</h2>
          </div>
          {upcomingList.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-secondary)', fontSize: '13.5px' }}>
              No upcoming revisions queued yet.
            </div>
          ) : (
            upcomingList.map(rev => {
              const info = getProblemInfo(rev);
              return (
                <div key={rev.id || rev._id} className="revision-card">
                  <div className="rev-status-dot" style={{ background: 'var(--accent)' }} />
                  <div className="rev-body">
                    <div className="rev-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Link to={`/problems/${info.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {info.title}
                      </Link>
                      <span className={`badge badge-${info.difficulty === 'Easy' ? 'success' : info.difficulty === 'Hard' ? 'danger' : 'warning'}`}>
                        {info.difficulty}
                      </span>
                    </div>
                    <div className="rev-reason">
                      <strong>Reason:</strong> {formatReason(rev.reason)} • <strong>Focus:</strong> {rev.focus}
                    </div>
                    <div className="rev-meta-row">
                      <span className="badge badge-accent">Scheduled for {rev.formattedDate}</span>
                      {info.patterns.length > 0 && (
                        <span className="badge badge-neutral">{info.patterns.join(', ')}</span>
                      )}
                    </div>
                  </div>
                  <div className="rev-right">
                    <button className="btn btn-secondary btn-sm" onClick={() => handleStartRevision(rev)}>
                      Preview
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Schedule Manual Revision Modal */}
      <div className={`modal-overlay ${modalOpen ? 'open' : ''}`}>
        <div className="modal" style={{ maxWidth: '480px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>Schedule Revision</h3>
            <button className="icon-btn" onClick={() => setModalOpen(false)}><X size={18} /></button>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '18px' }}>
            Manually queue a problem for spaced repetition with your own custom focus notes.
          </p>

          <form onSubmit={handleCreateManualRevision} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Select Problem:
              </label>
              <select
                className="input"
                value={selectedProblemId}
                onChange={(e) => setSelectedProblemId(e.target.value)}
                required
                style={{ width: '100%' }}
              >
                {safeProblems.map(p => (
                  <option key={p._id || p.id} value={p._id || p.id}>
                    {p.title} ({p.difficulty} · {(p.patterns || []).join(', ') || 'General'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for Revision:
              </label>
              <select
                className="input"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                style={{ width: '100%' }}
              >
                <option value="LowConfidence">Low Confidence (Rated 1-2 Stars)</option>
                <option value="HintsUsed">Needed Hints During Attempt</option>
                <option value="NeedToRevisit">Tricky Variation / Revisit Needed</option>
                <option value="CouldNotSolve">Struggled with Solution</option>
                <option value="Manual">Manual Spaced Repetition Practice</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Your Focus / Notes (Why you want to revise):
              </label>
              <textarea
                className="input"
                rows={3}
                placeholder="e.g. Mixed up pointer responsibilities on duplicate edge cases; re-verify boundary condition..."
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                style={{ width: '100%', resize: 'vertical' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Scheduled Date:
              </label>
              <input
                type="date"
                className="input"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Scheduling...' : 'Schedule Revision'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
