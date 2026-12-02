import type { Request, Response } from "express";
import { BookingError, bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  const payload = req.body;

  if (
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    Object.keys(payload).length !== 2 ||
    typeof payload.event_id !== "number" ||
    !Number.isInteger(payload.event_id) ||
    payload.event_id <= 0 ||
    typeof payload.tickets_booked !== "number" ||
    !Number.isInteger(payload.tickets_booked) ||
    payload.tickets_booked <= 0
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide a valid event_id and positive tickets_booked",
    });
    return;
  }

  try {
    const result = await bookingService.createBookingInDB(
      res.locals.userId,
      payload,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to book tickets",
    });
  }
};

export const bookingController = {
  createBooking,
};
