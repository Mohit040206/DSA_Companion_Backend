const mongoose = require("mongoose");
const Revision = require("./revision.model");
const Problem = require("../problem/problem.model");
const Attempt = require("../attempt/attempt.model");


// =====================================================
// CREATE REVISION
// =====================================================

const createRevision = async (
  userId,
  problemId,
  sourceAttemptId,
  reason,
  focus,
  scheduledFor
) => {
  // 1. Check problem exists
  const problem = await Problem.findById(problemId);

  if (!problem) {
    const error = new Error("Question not found.");
    error.statusCode = 404;
    throw error;
  }

  // 2. Check source attempt exists if provided, or find latest user attempt for this problem
  let attempt = null;
  if (sourceAttemptId && mongoose.isValidObjectId(sourceAttemptId)) {
    attempt = await Attempt.findOne({ _id: sourceAttemptId, userId });
  } else {
    attempt = await Attempt.findOne({ userId, problemId }).sort({ createdAt: -1 });
  }

  // 3. Update existing pending revision or create new
  const existingRevision = await Revision.findOne({
    userId,
    problemId,
    status: "Pending"
  });

  const validReasons = [
    "LowConfidence",
    "HintsUsed",
    "SolvedWithExternalHelp",
    "CouldNotSolve",
    "NeedToRevisit",
    "RepeatedMistakes",
    "AIEvaluationRetry",
    "Manual"
  ];
  const finalReason = validReasons.includes(reason) ? reason : "Manual";

  if (existingRevision) {
    existingRevision.reason = finalReason;
    existingRevision.focus = focus || existingRevision.focus || "User scheduled revision";
    if (scheduledFor) existingRevision.scheduledFor = new Date(scheduledFor);
    if (attempt) existingRevision.sourceAttemptId = attempt._id;
    await existingRevision.save();
    return existingRevision;
  }

  // 4. Create revision
  const revision = await Revision.create({
    userId,
    problemId,
    sourceAttemptId: attempt ? attempt._id : undefined,
    reason: finalReason,
    focus: focus || "User scheduled revision to master pattern.",
    scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
    status: "Pending"
  });

  return revision;
};


// =====================================================
// GET REVISION BY ID
// =====================================================

const getRevisionById = async (userId, revisionId) => {

  const revision = await Revision.findOne({
    _id: revisionId,
    userId
  });

  if (!revision) {
    const error = new Error("Revision not found.");
    error.statusCode = 404;
    throw error;
  }

  return revision;
};


// =====================================================
// GET USER REVISIONS
// =====================================================

const getUserRevisions = async (userId, options = {}) => {
  const status = typeof options === 'string' ? options : options.status;
  const filter = {
    userId
  };

  if (status && status !== 'All') {
    filter.status = status;
  }

  const page = Math.max(1, parseInt(options.page) || 1);
  const limit = options.limit !== undefined ? parseInt(options.limit) : (typeof options === 'string' ? 0 : 15);

  const enrichRevision = (r) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 24 * 60 * 60 * 1000;
    const schedDate = r.scheduledFor ? new Date(r.scheduledFor) : (r.createdAt ? new Date(r.createdAt) : now);
    const schedTime = schedDate.getTime();

    let scheduleCategory = 'upcoming';
    let overdueByDays = 0;
    if (schedTime < startOfToday) {
      scheduleCategory = 'overdue';
      overdueByDays = Math.max(1, Math.floor((startOfToday - schedTime) / (1000 * 60 * 60 * 24)));
    } else if (schedTime < endOfToday) {
      scheduleCategory = 'today';
    } else {
      scheduleCategory = 'upcoming';
    }

    return {
      ...r,
      scheduleCategory,
      overdueByDays
    };
  };

  if (limit <= 0 || options.all === true || options.all === 'true') {
    const rawRevisions = await Revision.find(filter)
      .populate("problemId", "title difficulty platform patterns")
      .sort({ createdAt: -1 })
      .lean();
    const revisions = rawRevisions.map(enrichRevision);
    return {
      revisions,
      pagination: {
        page: 1,
        limit: revisions.length,
        total: revisions.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false
      }
    };
  }

  const skip = (page - 1) * limit;
  const [rawRevisions, total] = await Promise.all([
    Revision.find(filter)
      .populate("problemId", "title difficulty platform patterns")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Revision.countDocuments(filter)
  ]);

  const revisions = rawRevisions.map(enrichRevision);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    revisions,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  };
};


// =====================================================
// START REVISION
// =====================================================

const startRevision = async (userId, revisionId) => {

  // 1. Find revision belonging to user
  const revision = await Revision.findOne({
    _id: revisionId,
    userId
  });

  if (!revision) {
    const error = new Error("Revision not found.");
    error.statusCode = 404;
    throw error;
  }


  // 2. Revision must be pending
  if (revision.status !== "Pending") {
    const error = new Error(
      `Revision cannot be started because it is already ${revision.status}.`
    );

    error.statusCode = 409;
    throw error;
  }


  // 3. Make sure problem still exists
  const problem = await Problem.findById(revision.problemId);

  if (!problem) {
    const error = new Error("Question not found.");
    error.statusCode = 404;
    throw error;
  }


  // 4. Make sure user doesn't already have an active attempt
  const activeAttempt = await Attempt.findOne({
    userId,
    completedAt: { $exists: false }
  });

  if (activeAttempt) {
    const error = new Error(
      "You already have an active attempt."
    );

    error.statusCode = 409;
    throw error;
  }


  // 5. Make sure this revision hasn't already created an attempt
  if (revision.completedByAttemptId) {
    const error = new Error(
      "This revision has already been started."
    );

    error.statusCode = 409;
    throw error;
  }


  // 6. Create new Attempt
  const attempt = await Attempt.create({
    userId,
    problemId: revision.problemId,
    sessions: [
      {
        startedAt: new Date()
      }
    ]
  });


  // 7. Link attempt to revision
  revision.completedByAttemptId = attempt._id;

  await revision.save();


  return {
    revision,
    attempt
  };
};


// =====================================================
// SKIP REVISION
// =====================================================

const skipRevision = async (userId, revisionId) => {

  const revision = await Revision.findOne({
    _id: revisionId,
    userId
  });

  if (!revision) {
    const error = new Error("Revision not found.");
    error.statusCode = 404;
    throw error;
  }


  if (revision.status !== "Pending") {
    const error = new Error(
      `Revision cannot be skipped because it is already ${revision.status}.`
    );

    error.statusCode = 409;
    throw error;
  }


  revision.status = "Skipped";

  await revision.save();

  return revision;
};


// =====================================================
// COMPLETE REVISION
// =====================================================

const completeRevision = async (userId, attemptId) => {

  const revision = await Revision.findOne({
    userId,
    completedByAttemptId: attemptId,
    status: "Pending"
  });

  if (!revision) {
    return null;
  }


  revision.status = "Completed";
  revision.completedAt = new Date();

  await revision.save();

  return revision;
};


module.exports = {
  createRevision,
  getRevisionById,
  getUserRevisions,
  startRevision,
  skipRevision,
  completeRevision
};