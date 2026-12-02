import type { Response } from "express";

export interface TFieldError {
  field: string;
  message: string;
}

export const sendValidationError = (
  res: Response,
  errors: TFieldError[],
) =>
  res.status(400).json({
    success: false,
    message: "Validation Error",
    errors,
  });

