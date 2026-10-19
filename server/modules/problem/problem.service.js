const Problem = require("./problem.model");
const Attempt = require("../attempt/attempt.model");
const Revision = require("../revision/revision.model");
const PatternService = require("../pattern/pattern.service");

const addProblem = async (problemData) => {
    const problem = new Problem(problemData);
    const saved = await problem.save();

    // Auto-register and persist any new pattern in MongoDB via AI
    if (Array.isArray(problemData.patterns)) {
        for (const pat of problemData.patterns) {
            PatternService.ensurePatternExists(pat).catch(err => {
                console.warn(`Error registering pattern ${pat}:`, err.message);
            });
        }
    }
    return saved;
};

const getAllProblem = async (filters = {}) => {
    const query = {};

    if (filters.difficulty && filters.difficulty !== 'All') {
        query.difficulty = filters.difficulty;
    }
    if (filters.platform && filters.platform !== 'All') {
        query.platform = filters.platform;
    }
    if (filters.pattern && filters.pattern !== 'All') {
        const raw = filters.pattern.trim();
        const lower = raw.toLowerCase();
        let regexStr;

        if (lower === 'linked list' || lower === 'linkedlist') {
            regexStr = 'linked\\s*list';
        } else if (lower === 'trees' || lower === 'tree') {
            regexStr = 'tree';
        } else if (lower === 'graph' || lower === 'graphs') {
            regexStr = 'graph';
        } else if (lower === 'heap') {
            regexStr = 'heap|priority\\s*queue';
        } else if (lower === 'stack') {
            regexStr = 'stack';
        } else if (lower === 'matrix') {
            regexStr = 'matrix';
        } else if (lower === 'intervals') {
            regexStr = 'interval';
        } else if (lower === 'backtracking') {
            regexStr = 'backtrack';
        } else if (lower === 'trie') {
            regexStr = 'trie';
        } else if (lower === 'greedy') {
            regexStr = 'greedy';
        } else if (lower === 'fast & slow pointers') {
            regexStr = 'fast\\s*&\\s*slow';
        } else if (lower === 'depth-first search') {
            regexStr = 'dfs|depth-first';
        } else if (lower === 'breadth-first search') {
            regexStr = 'bfs|breadth-first';
        } else {
            regexStr = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
        }

        query.patterns = { $regex: regexStr, $options: 'i' };
    }
    if (filters.tier && filters.tier !== 'all') {
        query.tier = filters.tier;
    }
    if (filters.search) {
        query.title = { $regex: filters.search, $options: "i" };
    }

    // User-specific progress mapping
    let userAttemptMap = new Map();
    let pendingRevisionSet = new Set();

    if (filters.userId) {
        try {
            const [userAttempts, pendingRevisions] = await Promise.all([
                Attempt.find({ userId: filters.userId })
                    .select("problemId outcome confidence hintsUsed createdAt")
                    .sort({ createdAt: -1 })
                    .lean(),
                Revision.find({ userId: filters.userId, status: "Pending" })
                    .select("problemId")
                    .lean()
            ]);

            pendingRevisions.forEach(r => {
                if (r.problemId) pendingRevisionSet.add(r.problemId.toString());
            });

            userAttempts.forEach(att => {
                if (!att.problemId) return;
                const pIdStr = att.problemId.toString();
                const isSolvedOutcome = att.outcome && att.outcome.toLowerCase().startsWith("solved");
                const existing = userAttemptMap.get(pIdStr);
                if (!existing) {
                    userAttemptMap.set(pIdStr, {
                        attemptCount: 1,
                        latestAttemptId: att._id,
                        isSolved: isSolvedOutcome
                    });
                } else {
                    existing.attemptCount += 1;
                    if (isSolvedOutcome) existing.isSolved = true;
                }
            });

            // Filter by user-computed status if requested
            if (filters.status && filters.status !== 'All') {
                if (filters.status === 'Solved') {
                    const solvedIds = Array.from(userAttemptMap.entries())
                        .filter(([id, s]) => s.isSolved && !pendingRevisionSet.has(id))
                        .map(([id]) => id);
                    query._id = { $in: solvedIds };
                } else if (filters.status === 'Needs Revision') {
                    query._id = { $in: Array.from(pendingRevisionSet) };
                } else if (filters.status === 'In Progress') {
                    const inProgIds = Array.from(userAttemptMap.entries())
                        .filter(([id, s]) => !s.isSolved && !pendingRevisionSet.has(id))
                        .map(([id]) => id);
                    query._id = { $in: inProgIds };
                } else if (filters.status === 'Not Attempted') {
                    const attemptedIds = Array.from(userAttemptMap.keys());
                    query._id = { $nin: attemptedIds };
                }
            }
        } catch (err) {
            console.warn("Error fetching user progress in getAllProblem:", err.message);
        }
    } else if (filters.status && filters.status !== 'All') {
        query.status = filters.status;
    }

    const enrichProblem = (p) => {
        const pIdStr = p._id.toString();
        const userStat = userAttemptMap.get(pIdStr);
        const hasPendingRev = pendingRevisionSet.has(pIdStr);

        let status = "Not Attempted";
        if (hasPendingRev) {
            status = "Needs Revision";
        } else if (userStat && userStat.isSolved) {
            status = "Solved";
        } else if (userStat && userStat.attemptCount > 0) {
            status = "In Progress";
        }

        return {
            ...p,
            status,
            isSolved: Boolean(userStat && userStat.isSolved),
            hasPendingRevision: hasPendingRev,
            attemptCount: userStat ? userStat.attemptCount : 0,
            latestAttemptId: userStat ? userStat.latestAttemptId : null
        };
    };

    const page = Math.max(1, parseInt(filters.page) || 1);
    const limit = filters.limit !== undefined ? parseInt(filters.limit) : 15;

    // If explicit all=true or limit <= 0, return all records
    if (limit <= 0 || filters.all === true || filters.all === 'true') {
        const rawProblems = await Problem.find(query)
            .select("title difficulty platform patterns estimatedTime status url order tier concepts createdBy createdAt")
            .sort({ order: 1, createdAt: 1 })
            .lean();
        const problems = rawProblems.map(enrichProblem);
        return {
            problems,
            pagination: {
                page: 1,
                limit: problems.length,
                total: problems.length,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false
            }
        };
    }

    const skip = (page - 1) * limit;
    const [rawProblems, total] = await Promise.all([
        Problem.find(query)
            .select("title difficulty platform patterns estimatedTime status url order tier concepts createdBy createdAt")
            .sort({ order: 1, createdAt: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Problem.countDocuments(query)
    ]);

    const problems = rawProblems.map(enrichProblem);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
        problems,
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

const getProblemById = async (id, userId = null) => {
    try {
        const problem = await Problem.findById(id).populate("createdBy", "name username email").lean();
        if (!problem) {
            const error = new Error("Problem not found");
            error.statusCode = 404;
            throw error;
        }

        if (userId) {
            const [userAttempts, pendingRev] = await Promise.all([
                Attempt.find({ userId, problemId: id }).sort({ createdAt: -1 }).lean(),
                Revision.findOne({ userId, problemId: id, status: "Pending" }).lean()
            ]);

            const attemptCount = userAttempts.length;
            const latestAttempt = userAttempts[0] || null;
            const isSolved = userAttempts.some(a => a.outcome && a.outcome.toLowerCase().startsWith("solved"));

            let status = "Not Attempted";
            if (pendingRev) {
                status = "Needs Revision";
            } else if (isSolved) {
                status = "Solved";
            } else if (attemptCount > 0) {
                status = "In Progress";
            }

            problem.status = status;
            problem.attemptCount = attemptCount;
            problem.latestAttemptId = latestAttempt ? latestAttempt._id : null;
        }

        return problem;
        return problem;
    } catch (err) {
        if (err.name === 'CastError') {
            const error = new Error("Problem not found");
            error.statusCode = 404;
            throw error;
        }
        throw err;
    }
};

const updateProblem = async (id, updateData) => {
    const problem = await Problem.findByIdAndUpdate(id, updateData, { new: true });
    if (!problem) {
        const error = new Error("Problem not found");
        error.statusCode = 404;
        throw error;
    }
    return problem;
};

const deleteProblem = async (id) => {
    const problem = await Problem.findByIdAndDelete(id);
    if (!problem) {
        const error = new Error("Problem not found");
        error.statusCode = 404;
        throw error;
    }
    return problem;
};

const bulkAddProblems = async (problemsArray, userId) => {
    const prepared = problemsArray.map(p => ({
        ...p,
        createdBy: userId
    }));
    return await Problem.insertMany(prepared);
};

module.exports = {
    addProblem,
    getAllProblem,
    getProblemById,
    updateProblem,
    deleteProblem,
    bulkAddProblems
};