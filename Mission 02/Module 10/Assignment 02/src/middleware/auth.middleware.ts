import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { pool } from "../db";
import config from "../config";
import { AppError } from "../utils/app-error";

type TAuthUser = {
  id: number;
  role: "attendee" | "organizer";
};

const getAuthenticatedUser = async (req: Request): Promise<TAuthUser> => {
  const authorization = req.get("authorization")?.trim();
  const token = authorization?.replace(/^Bearer\s+/i, "");

  if (!token || /\s/.test(token)) {
    throw new AppError(401, "Authentication required");
  }

  let decoded: string | JwtPayload;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.id !== "number" ||
    !Number.isInteger(decoded.id) ||
    decoded.id <= 0 ||
    (decoded.role !== "attendee" && decoded.role !== "organizer")
  ) {
    throw new AppError(401, "Invalid or expired token");
  }

  const userResult = await pool.query(
    `SELECT role, is_active FROM users WHERE id = $1`,
    [decoded.id],
  );
  const user = userResult.rows[0];

  if (
    !user ||
    !user.is_active ||
    user.role !== decoded.role
  ) {
    throw new AppError(401, "Invalid or expired token");
  }

  return {
    id: decoded.id,
    role: decoded.role,
  };
};

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    req.user = await getAuthenticatedUser(req);
    next();
  } catch (error) {
    next(error);
  }
};

export const organizerAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    req.user = await getAuthenticatedUser(req);

    if (req.user.role !== "organizer") {
      throw new AppError(403, "Only organizers can create events");
    }

    next();
  } catch (error) {
    next(error);
  }
};
