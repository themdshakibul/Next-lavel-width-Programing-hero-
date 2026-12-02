import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../db";
import config from "../../config";
import { AppError } from "../../utils/app-error";
import type { TSignup, Tauth } from "./auth.interface";

const isDuplicateEmailError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "23505";

const registerUser = async (payload: TSignup) => {
  const hashPassword = await bcrypt.hash(payload.password, 10);

  try {
    const result = await pool.query(
      `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING id, name, email, role, created_at, updated_at
      `,
      [
        payload.name,
        payload.email,
        hashPassword,
        payload.role ?? null,
      ],
    );

    return result.rows[0];
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      throw new AppError(409, "Email is already registered");
    }

    throw error;
  }
};

const loginUserIntoDB = async (payload: Tauth) => {
  const result = await pool.query(
    `
      SELECT id, name, email, password, role, is_active
      FROM users
      WHERE email = $1
    `,
    [payload.email],
  );
  const user = result.rows[0];

  if (
    !user ||
    !user.is_active ||
    !(await bcrypt.compare(payload.password, user.password))
  ) {
    throw new AppError(401, "Invalid email or password");
  }

  const signOptions: SignOptions = {
    expiresIn: config.jwtExpiresIn as Exclude<
      SignOptions["expiresIn"],
      undefined
    >,
  };
  const token = jwt.sign(
    { id: user.id, role: user.role },
    config.jwtSecret,
    signOptions,
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  registerUser,
  loginUserIntoDB,
};
