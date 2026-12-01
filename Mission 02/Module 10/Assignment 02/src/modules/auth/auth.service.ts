import bcrypt from "bcryptjs";
import { pool } from "../../db";
import type { Tauth } from "./auth.interface";
import jwt from "jsonwebtoken";

const loginUserIntoDB = async (payload: Tauth) => {
  const { email, password } = payload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [email],
  );

  if (user.rowCount === 0) {
    throw new Error("Invalid credentials!!");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new Error("Invalid credentials!!");
  }

  if (!user.rows[0].is_active) {
    throw new Error("Access denied!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    password: user.rows[0].password,
  };

  //   const accessToken = await jwt.sign();

  delete user.rows[0].password;
  return user;
};

export const authService = {
  loginUserIntoDB,
};
