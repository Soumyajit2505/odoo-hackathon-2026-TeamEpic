const db = require("../config/db");

const listUsers = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.email, r.name AS role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       ORDER BY u.id`
    );

    res.status(200).json({ success: true, users: rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { listUsers };