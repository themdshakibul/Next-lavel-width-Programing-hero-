import type { Request, Response } from "express";
import { sendValidationError } from "../../utils/http-response";
import { authService } from "./auth.service";

const signupUser = async (req: Request, res: Response) => {
  const payload = req.body;

  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    sendValidationError(res, [
      { field: "body", message: "Request body must be an object" },
    ]);
    return;
  }

  const { name, email, password, role } = payload;
  const errors = [];

  if (typeof name !== "string" || !name.trim()) {
    errors.push({ field: "name", message: "Must be a non-empty string" });
  }
  if (
    typeof email !== "string" ||
    !/^\S+@\S+\.\S+$/.test(email.trim())
  ) {
    errors.push({ field: "email", message: "Must be a valid email address" });
  }
  if (typeof password !== "string" || !password) {
    errors.push({ field: "password", message: "Must be a non-empty string" });
  }
  if (role !== undefined && role !== "attendee" && role !== "organizer") {
    errors.push({
      field: "role",
      message: "Must be attendee or organizer",
    });
  }
  for (const field of Object.keys(payload)) {
    if (!["name", "email", "password", "role"].includes(field)) {
      errors.push({ field, message: "Unknown field" });
    }
  }
  if (errors.length > 0) {
    sendValidationError(res, errors);
    return;
  }

  const user = await authService.registerUser({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role,
  });

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

const loginUser = async (req: Request, res: Response) => {
  const payload = req.body;

  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    sendValidationError(res, [
      { field: "body", message: "Request body must be an object" },
    ]);
    return;
  }

  const { email, password } = payload;
  const errors = [];

  if (typeof email !== "string" || !email.trim()) {
    errors.push({ field: "email", message: "Must be a valid email address" });
  }
  if (typeof password !== "string" || !password) {
    errors.push({ field: "password", message: "Must be provided" });
  }
  for (const field of Object.keys(payload)) {
    if (field !== "email" && field !== "password") {
      errors.push({ field, message: "Unknown field" });
    }
  }
  if (errors.length > 0) {
    sendValidationError(res, errors);
    return;
  }

  const result = await authService.loginUserIntoDB({
    email: email.trim().toLowerCase(),
    password,
  });

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const authController = {
  signupUser,
  loginUser,
};
