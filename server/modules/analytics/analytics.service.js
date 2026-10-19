const mongoose = require("mongoose");
const Attempt = require("../attempt/attempt.model");
const Revision = require("../revision/revision.model");
const Problem = require("../problem/problem.model");

/**
 * Get comprehensive analytics and progress telemetry for authenticated user.
 * Strictly calculates all metrics from actual MongoDB records for userId.
 */
const getUserAnalytics = async (userId) => {
  if (!userId) {
    const error = new Error("User ID is required for analytics.");
    error.statusCode = 401;
    throw error;
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);

  // 1. Fetch user's attempts and revisions in parallel
  const [attempts, revisions] = await Promise.all([
    Attempt.find({ userId: userObjectId })
      .populate("problemId", "title difficulty platform patterns")
      .sort({ createdAt: -1 })
      .lean(),
    Revision.find({ userId: userObjectId })
      .populate("problemId", "title difficulty platform patterns")
      .sort({ createdAt: -1 })
      .lean()
  ]);

  const totalAttempts = attempts.length;

  // 2. Performance breakdown
  const solvedClean = attempts.filter(
    (a) =>
      (a.outcome === "Solved" || a.outcome === "SolvedClean") &&
      (!a.hintsUsed || a.hintsUsed === 0)
  ).length;

  const solvedWithHints = attempts.filter(
    (a) =>
      a.outcome === "SolvedWithHints" ||
      a.outcome === "Solved with hints" ||
      (a.hintsUsed > 0 && (a.outcome === "Solved" || a.outcome === "SolvedClean"))
  ).length;

  const solvedWithHelp = attempts.filter(
    (a) =>
      a.outcome === "SolvedWithExternalHelp" ||
      a.outcome === "Solved with external help" ||
      a.outcome === "NeedSolution" ||
      a.outcome === "Need solution"
  ).length;

  const couldNotSolve = attempts.filter(
    (a) => a.outcome === "CouldNotSolve" || a.outcome === "Could not solve"
  ).length;

  const totalSolvedAny = solvedClean + solvedWithHints + solvedWithHelp;
  const autonomyPct =
    totalAttempts > 0 ? Math.round((solvedClean / totalAttempts) * 100) : 0;

  // 3. Confidence Trajectory
  const confidenceRatings = attempts
    .map((a) => Number(a.confidence))
    .filter((c) => !isNaN(c) && c > 0);

  const avgConfidence =
    confidenceRatings.length > 0
      ? (
          confidenceRatings.reduce((sum, val) => sum + val, 0) /
          confidenceRatings.length
        ).toFixed(1)
      : "0.0";

  // 4. Outcome distribution data for donut chart
  const outcomeData = [
    {
      label: "Solved Clean",
      count: solvedClean,
      color: "#35B779",
      pct: totalAttempts > 0 ? Math.round((solvedClean / totalAttempts) * 100) : 0
    },
    {
      label: "Solved with Hints",
      count: solvedWithHints,
      color: "#38bdf8",
      pct: totalAttempts > 0 ? Math.round((solvedWithHints / totalAttempts) * 100) : 0
    },
    {
      label: "External Help",
      count: solvedWithHelp,
      color: "#F0A63A",
      pct: totalAttempts > 0 ? Math.round((solvedWithHelp / totalAttempts) * 100) : 0
    },
    {
      label: "Could Not Solve",
      count: couldNotSolve,
      color: "#E0646B",
      pct: totalAttempts > 0 ? Math.round((couldNotSolve / totalAttempts) * 100) : 0
    }
  ];

  // 5. Pattern detection strictly from user's attempted problems
  const patternStatsMap = {};
  attempts.forEach((a) => {
    const pats =
      a.problemId?.patterns ||
      (Array.isArray(a.patterns) ? a.patterns : []);
    pats.forEach((p) => {
      if (!patternStatsMap[p]) {
        patternStatsMap[p] = { total: 0, solved: 0 };
      }
      patternStatsMap[p].total++;
      if (
        a.outcome === "Solved" ||
        a.outcome === "SolvedClean" ||
        a.outcome === "SolvedWithHints" ||
        a.outcome === "Solved with hints"
      ) {
        patternStatsMap[p].solved++;
      }
    });
  });

  const getPatternIcon = (name) => {
    const lower = (name || "").toLowerCase();
    if (lower.includes("hash")) return "🧩";
    if (lower.includes("pointer")) return "↔️";
    if (lower.includes("sliding")) return "🪟";
    if (lower.includes("prefix")) return "∑";
    if (lower.includes("tree") || lower.includes("bst")) return "🌲";
    if (lower.includes("graph")) return "🕸️";
    if (lower.includes("dp") || lower.includes("dynamic")) return "⚡";
    if (lower.includes("heap") || lower.includes("priority")) return "⛰️";
    if (lower.includes("binary search")) return "🔍";
    if (lower.includes("backtrack")) return "🔄";
    return "📌";
  };

  const patternEntries = Object.entries(patternStatsMap).map(([pName, stat]) => {
    const pct = stat.total > 0 ? Math.round((stat.solved / stat.total) * 100) : 0;
    return {
      name: pName,
      total: stat.total,
      solved: stat.solved,
      pct,
      icon: getPatternIcon(pName),
      status: pct >= 70 ? "Strong" : "Weak / In Revision"
    };
  });

  const strongPatterns = patternEntries.filter((p) => p.pct >= 70);
  const weakPatterns = patternEntries.filter((p) => p.pct < 70);

  // 6. Weekly Solved & Revision Velocity (5 weeks)
  const now = new Date();
  const weekSolved = [0, 0, 0, 0, 0];
  const weekRevisions = [0, 0, 0, 0, 0];

  attempts.forEach((a) => {
    const date = new Date(a.completedAt || a.createdAt || now);
    const diffWeeks = Math.floor((now - date) / (7 * 24 * 60 * 60 * 1000));
    if (diffWeeks >= 0 && diffWeeks < 5) {
      weekSolved[4 - diffWeeks]++;
    }
  });

  revisions.forEach((r) => {
    // Only count revisions the user actually attempted and completed
    if (r.status === "Completed" && (r.completedAt || r.updatedAt)) {
      const date = new Date(r.completedAt || r.updatedAt);
      const diffWeeks = Math.floor((now - date) / (7 * 24 * 60 * 60 * 1000));
      if (diffWeeks >= 0 && diffWeeks < 5) {
        weekRevisions[4 - diffWeeks]++;
      }
    }
  });

  const weeklyVelocity = weekSolved.map((solvedCount, idx) => ({
    week: `Wk ${idx + 1}`,
    solved: solvedCount,
    revisions: weekRevisions[idx] || 0
  }));

  // 7. Landmark attempts progression (chronological order of real attempts)
  const chronologicalAttempts = [...attempts].reverse();
  const landmarkCallouts = chronologicalAttempts.slice(-4).map((a, idx) => {
    const isClean =
      (a.outcome === "Solved" || a.outcome === "SolvedClean") &&
      (!a.hintsUsed || a.hintsUsed === 0);
    const xPos = [75, 175, 340, 440][idx] || 100 + idx * 90;
    const yPos = [88, 110, 105, 65][idx] || 85;
    return {
      problemId: a.problemId?._id || a.problemId,
      title: a.problemId?.title || a.problemTitle || `Problem ${idx + 1}`,
      rating: `${a.confidence || 3} ⭐`,
      status: isClean
        ? "Solved Clean"
        : a.hintsUsed > 0
        ? "Solved with hints"
        : a.outcome,
      x: xPos,
      y: yPos,
      color: isClean ? "#35B779" : "#38bdf8"
    };
  });

  // 8. Ebbinghaus Memory Decay Predictor
  // Calculate retention from days elapsed and repetition strength
  const distinctProblems = [];
  const seenProblems = new Set();
  for (const att of attempts) {
    const pId = (att.problemId?._id || att.problemId || "").toString();
    if (pId && !seenProblems.has(pId)) {
      seenProblems.add(pId);
      distinctProblems.push(att);
    }
  }

  const ebbinghausNodes = distinctProblems.slice(0, 3).map((att, idx) => {
    const date = new Date(att.completedAt || att.createdAt || now);
    const daysElapsed = Math.max(0.1, (now - date) / (1000 * 60 * 60 * 24));
    const stability = 1.5 + (att.confidence || 3) * 1.8;
    // R = e^(-t / S)
    const retention = Math.min(100, Math.max(15, Math.round(Math.exp(-daysElapsed / stability) * 100)));

    return {
      problemId: att.problemId?._id || att.problemId,
      title: att.problemId?.title || "Problem",
      pattern: att.problemId?.patterns?.[0] || "General",
      retentionPct: retention,
      daysElapsed: Math.round(daysElapsed),
      confidence: att.confidence || 3,
      cx: [50, 210, 360][idx] || 50,
      cy: [30, 72, 103][idx] || 50,
      color: retention >= 70 ? "#38bdf8" : retention >= 40 ? "#F0A63A" : "#E0646B"
    };
  });

  // Pending revision alert
  const pendingRev = revisions.find((r) => r.status === "Pending");
  const urgentAlert = pendingRev
    ? {
        problemId: pendingRev.problemId?._id || pendingRev.problemId,
        title: pendingRev.problemId?.title || "Pending Question",
        pattern: pendingRev.problemId?.patterns?.[0] || "Algorithmic Pattern",
        reason: pendingRev.reason || "Scheduled Revision",
        scheduledFor: pendingRev.scheduledFor
      }
    : null;

  return {
    totalAttempts,
    avgConfidence,
    autonomyPct,
    activePatternsCount: Object.keys(patternStatsMap).length,
    revisionsQueued: revisions.filter((r) => r.status === "Pending").length,
    outcomeData,
    strongPatterns,
    weakPatterns,
    weeklyVelocity,
    landmarkCallouts,
    ebbinghausNodes,
    urgentAlert
  };
};

module.exports = {
  getUserAnalytics
};
