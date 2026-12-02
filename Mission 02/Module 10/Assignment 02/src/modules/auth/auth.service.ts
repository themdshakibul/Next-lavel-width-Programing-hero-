import bcrypt from "bcryptjs";
import { pool } from "../../db";
import type { Tauth } from "./auth.interface";
import jwt from "jsonwebtoken";
import config from "../../config";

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

  const { id, name, password: passwords } = user.rows[0];

  const jwtPayload = {
    id: id,
    name: name,
    password: passwords,
  };

  const accessToken = await jwt.sign(jwtPayload, config.accessToken, {
    expiresIn: "1d",
  });

  delete user.rows[0].password;
  return { accessToken, user: user.rows[0] };
};

export const authService = {
  loginUserIntoDB,
};
