const analyticsService = require("./analytics.service");

const getUserAnalytics = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Please log in to view analytics.",
        code: 401
      });
    }

    const telemetry = await analyticsService.getUserAnalytics(userId);

    return res.status(200).json({
      success: true,
      message: "User analytics telemetry fetched successfully.",
      code: 200,
      data: telemetry
    });
  } catch (err) {
    console.error("[analytics.controller] Error:", err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: statusCode === 500 ? "Failed to calculate analytics telemetry." : err.message,
      code: statusCode
    });
  }
};

module.exports = {
  getUserAnalytics
};
