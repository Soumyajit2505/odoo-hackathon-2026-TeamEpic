const db = require("../config/db");

const findByEmail = async (email) => {
    const { rows } = await db.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );
    return rows[0];
};

const findById = async (id) => {
    const { rows } = await db.query(
        `SELECT
            u.id,
            u.name,
            u.email,
            r.name AS role
         FROM users u
         JOIN roles r
           ON u.role_id = r.id
         WHERE u.id = $1`,
        [id]
    );
    return rows[0];
};

const createUser = async (name, email, password, roleId = 1) => {
    const { rows } = await db.query(
        `INSERT INTO users
        (name,email,password_hash,role_id)
        VALUES($1,$2,$3,$4)
        RETURNING id,name,email,role_id`,
        [name, email, password, roleId]
    );

    return rows[0];
};

module.exports = {
    findByEmail,
    findById,
    createUser
};