import type { Request, Response } from "express";
import { EventServiceError, eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizer_id,
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof date !== "string" ||
      Number.isNaN(Date.parse(date)) ||
      typeof location !== "string" ||
      !location.trim() ||
      typeof total_seats !== "number" ||
      !Number.isInteger(total_seats) ||
      total_seats <= 0 ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0 ||
      Number(price.toFixed(2)) !== price ||
      typeof organizer_id !== "number" ||
      !Number.isInteger(organizer_id) ||
      organizer_id <= 0
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide valid event details",
      });
      return;
    }

    const result = await eventService.createEventIntoDB({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      date,
      location: location.trim(),
      total_seats,
      price,
      organizer_id,
    });

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error,
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = req.query.search;

    if (search !== undefined && typeof search !== "string") {
      res.status(400).json({
        success: false,
        message: "Search query must be a string",
      });
      return;
    }

    const result = await eventService.getAllEventsFromDB(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error,
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.id);
  const payload = req.body;

  if (
    !Number.isInteger(eventId) ||
    eventId <= 0 ||
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide valid event details",
    });
    return;
  }

  const allowedFields = new Set([
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ]);
  const fields = Object.keys(payload);

  if (fields.length === 0 || fields.some((field) => !allowedFields.has(field))) {
    res.status(400).json({
      success: false,
      message: "Provide at least one valid event field to update",
    });
    return;
  }

  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  if (
    (Object.prototype.hasOwnProperty.call(payload, "title") &&
      (typeof title !== "string" || !title.trim())) ||
    (Object.prototype.hasOwnProperty.call(payload, "description") &&
      (typeof description !== "string" || !description.trim())) ||
    (Object.prototype.hasOwnProperty.call(payload, "category") &&
      (typeof category !== "string" || !category.trim())) ||
    (Object.prototype.hasOwnProperty.call(payload, "date") &&
      (typeof date !== "string" || Number.isNaN(Date.parse(date)))) ||
    (Object.prototype.hasOwnProperty.call(payload, "location") &&
      (typeof location !== "string" || !location.trim())) ||
    (Object.prototype.hasOwnProperty.call(payload, "total_seats") &&
      (typeof total_seats !== "number" ||
        !Number.isInteger(total_seats) ||
        total_seats <= 0)) ||
    (Object.prototype.hasOwnProperty.call(payload, "price") &&
      (typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0 ||
        Number(price.toFixed(2)) !== price))
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide valid event details",
    });
    return;
  }

  const cleanPayload = {
    ...payload,
    ...(typeof title === "string" ? { title: title.trim() } : {}),
    ...(typeof description === "string"
      ? { description: description.trim() }
      : {}),
    ...(typeof category === "string" ? { category: category.trim() } : {}),
    ...(typeof location === "string" ? { location: location.trim() } : {}),
  };

  try {
    const result = await eventService.updateEventInDB(
      eventId,
      res.locals.userId,
      cleanPayload,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof EventServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to update event",
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    res.status(400).json({
      success: false,
      message: "Please provide a valid event ID",
    });
    return;
  }

  try {
    await eventService.deleteEventFromDB(eventId, res.locals.userId);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    if (error instanceof EventServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to delete event",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  updateEvent,
  deleteEvent,
};
