const express = require("express");
const { authMiddleware, authorize } = require("../../middleware/auth.middileware");
const { getUserAnalytics } = require("./analytics.controller");

const router = express.Router();

router.get("/", authMiddleware, authorize(["user", "admin"]), getUserAnalytics);

module.exports = router;
