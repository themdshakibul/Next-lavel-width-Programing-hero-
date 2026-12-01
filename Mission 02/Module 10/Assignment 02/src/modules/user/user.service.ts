import bcrypt from "bcryptjs";
import { pool } from "../../db";
import type { TUser } from "./user.interface";

const createUserIntoDB = async (payload: TUser) => {
  const { name, email, password, role } = payload;

  const hashPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `
    INSERT INTO users(name, email, password, role)
    VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
    `,
    [name, email, hashPassword, role ?? null],
  );

  delete result.rows[0].password;
  return result;
};

const getAllUserFromDB = async () => {
  const result = await pool.query(`
      SELECT * FROM users;
      `);

  for (const user of result.rows) {
    delete user.password;
  }

  return result;
};

const getSingleUserFromBD = async (id: string) => {
  const result = await pool.query(
    `
        SELECT * FROM users
        WHERE id=$1
        `,
    [id],
  );

  if (result.rows[0]) {
    delete result.rows[0].password;
  }

  return result;
};

const updateUserFromDB = async (payload: any, id: string) => {
  const { name, password, is_active } = payload;
  const hashPassword = password ? await bcrypt.hash(password, 10) : null;

  //! Coalesce user করা হয় যদি ডাটা  আপডেট না হয় তাহলে ওই আগের ডাটাই থাকবে
  const result = await pool.query(
    `
        UPDATE users
        SET

        name = COALESCE($1, name),
        password = COALESCE($2, password),
        is_active = COALESCE($3, is_active),
        updated_at = NOW()

        WHERE id=$4 RETURNING *
        `,
    [name ?? null, hashPassword, is_active ?? null, id],
  );

  delete result.rows[0].password;
  return result;
};

const deleteUserFromDB = async (id: string) => {
  const result = await pool.query(
    `
        DELETE FROM users
        WHERE id = $1
        `,
    [id],
  );

  return result;
};

export const userService = {
  createUserIntoDB,
  getAllUserFromDB,
  getSingleUserFromBD,
  updateUserFromDB,
  deleteUserFromDB,
};
