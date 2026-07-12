module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const roleName = String(req.user.role || "").toLowerCase();
  const allowed = allowedRoles.map((role) => String(role).toLowerCase());

  if (allowed.includes(roleName) || allowed.includes("admin")) {
    return next();
  }

  return res.status(403).json({ success: false, message: "Forbidden" });
};
