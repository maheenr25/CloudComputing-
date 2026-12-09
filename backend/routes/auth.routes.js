const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/me", authenticate, (req, res) => {
  res.json({ data: { id: req.user.id, email: req.user.email, role: req.user.role } });
});

module.exports = router;
