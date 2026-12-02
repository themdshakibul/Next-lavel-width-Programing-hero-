import type { Request, Response } from "express";
import { AppError } from "../../utils/app-error";
import { sendValidationError } from "../../utils/http-response";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  const payload = req.body;

  if (
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    sendValidationError(res, [
      { field: "body", message: "Request body must be an object" },
    ]);
    return;
  }

  const errors = [];
  if (
    typeof payload.event_id !== "number" ||
    !Number.isInteger(payload.event_id) ||
    payload.event_id <= 0
  ) {
    errors.push({ field: "event_id", message: "Must be a positive integer" });
  }
  if (
    typeof payload.tickets_booked !== "number" ||
    !Number.isInteger(payload.tickets_booked) ||
    payload.tickets_booked <= 0
  ) {
    errors.push({
      field: "tickets_booked",
      message: "Must be at least 1",
    });
  }
  for (const field of Object.keys(payload)) {
    if (field !== "event_id" && field !== "tickets_booked") {
      errors.push({ field, message: "Unknown field" });
    }
  }
  if (errors.length > 0) {
    sendValidationError(res, errors);
    return;
  }

  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const result = await bookingService.createBookingInDB(req.user.id, payload);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result,
  });
};

const getUserBookings = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const bookings = await bookingService.getUserBookingsFromDB(req.user.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancelBooking = async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    sendValidationError(res, [
      { field: "id", message: "Must be a positive integer" },
    ]);
    return;
  }

  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const result = await bookingService.cancelBookingInDB(
    bookingId,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
