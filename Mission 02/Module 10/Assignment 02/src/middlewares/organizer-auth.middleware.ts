import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { pool } from "../db";
import config from "../config";

const verifyAuthenticatedUser = async (
  req: Request,
  res: Response,
): Promise<boolean> => {
  const authorization = req.get("authorization")?.trim();
  const token = authorization?.replace(/^Bearer\s+/i, "");

  if (!token || /\s/.test(token)) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return false;
  }

  let decoded: string | JwtPayload;
  try {
    decoded = jwt.verify(token, config.accessToken);
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
    return false;
  }

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.id !== "number" ||
    !Number.isInteger(decoded.id) ||
    decoded.id <= 0
  ) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
    return false;
  }

  try {
    const userResult = await pool.query(
      `SELECT role, is_active FROM users WHERE id = $1`,
      [decoded.id],
    );

    if (userResult.rowCount === 0 || !userResult.rows[0].is_active) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return false;
    }

    res.locals.userId = decoded.id;
    res.locals.userRole = userResult.rows[0].role;
    return true;
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to authenticate user",
    });
    return false;
  }
};

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (await verifyAuthenticatedUser(req, res)) {
    next();
  }
};

export const organizerAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!(await verifyAuthenticatedUser(req, res))) {
    return;
  }

  if (res.locals.userRole !== "organizer") {
    res.status(403).json({
      success: false,
      message: "Only organizers can update events",
    });
    return;
  }

  next();
};
