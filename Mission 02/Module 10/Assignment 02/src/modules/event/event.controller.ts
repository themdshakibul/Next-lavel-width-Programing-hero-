import type { Request, Response } from "express";
import { AppError } from "../../utils/app-error";
import { sendValidationError } from "../../utils/http-response";
import type { TEventCreate, TEventUpdate } from "./event.interface";
import { eventService } from "./event.service";

const isObjectBody = (body: unknown): body is Record<string, unknown> =>
  body !== null && typeof body === "object" && !Array.isArray(body);

const getEventId = (value: unknown) => {
  if (typeof value !== "string") {
    return null;
  }

  const eventId = Number(value);
  return Number.isInteger(eventId) && eventId > 0 ? eventId : null;
};

const createEvent = async (req: Request, res: Response) => {
  const payload = req.body;

  if (!isObjectBody(payload)) {
    sendValidationError(res, [
      { field: "body", message: "Request body must be an object" },
    ]);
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
  const eventPayload: TEventCreate = {
    title: typeof title === "string" ? title.trim() : "",
    description: typeof description === "string" ? description.trim() : "",
    category: typeof category === "string" ? category.trim() : "",
    date: typeof date === "string" ? date : "",
    location: typeof location === "string" ? location.trim() : "",
    total_seats: typeof total_seats === "number" ? total_seats : 0,
    price: typeof price === "number" ? price : 0,
  };
  const validFields = new Set([
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ]);
  const errors = [];

  if (typeof title !== "string" || !title.trim()) {
    errors.push({ field: "title", message: "Must be a non-empty string" });
  }
  if (typeof description !== "string" || !description.trim()) {
    errors.push({
      field: "description",
      message: "Must be a non-empty string",
    });
  }
  if (typeof category !== "string" || !category.trim()) {
    errors.push({ field: "category", message: "Must be a non-empty string" });
  }
  if (typeof date !== "string" || Number.isNaN(Date.parse(date))) {
    errors.push({ field: "date", message: "Must be a valid date" });
  }
  if (typeof location !== "string" || !location.trim()) {
    errors.push({ field: "location", message: "Must be a non-empty string" });
  }
  if (
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0
  ) {
    errors.push({
      field: "total_seats",
      message: "Must be a positive integer",
    });
  }
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    Number(price.toFixed(2)) !== price
  ) {
    errors.push({
      field: "price",
      message: "Must be a non-negative amount with at most 2 decimals",
    });
  }
  for (const field of Object.keys(payload)) {
    if (!validFields.has(field)) {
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

  const event = await eventService.createEventIntoDB(
    eventPayload,
    req.user.id,
  );

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = req.query.search;

  if (search !== undefined && typeof search !== "string") {
    sendValidationError(res, [
      { field: "search", message: "Must be a string" },
    ]);
    return;
  }

  const events = await eventService.getAllEventsFromDB(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getSingleEvent = async (req: Request, res: Response) => {
  const eventId = getEventId(req.params.id);
  if (eventId === null) {
    sendValidationError(res, [
      { field: "id", message: "Must be a positive integer" },
    ]);
    return;
  }

  const event = await eventService.getSingleEventFromDB(eventId);
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

const updateEvent = async (req: Request, res: Response) => {
  const eventId = getEventId(req.params.id);
  if (eventId === null) {
    sendValidationError(res, [
      { field: "id", message: "Must be a positive integer" },
    ]);
    return;
  }

  if (!isObjectBody(req.body)) {
    sendValidationError(res, [
      { field: "body", message: "Request body must be an object" },
    ]);
    return;
  }

  const payload = req.body;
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
  const errors = [];

  if (fields.length === 0) {
    errors.push({ field: "body", message: "Provide at least one field to update" });
  }
  for (const field of fields) {
    if (!allowedFields.has(field)) {
      errors.push({ field, message: "Field cannot be updated" });
    }
  }

  if ("title" in payload && (typeof payload.title !== "string" || !payload.title.trim())) {
    errors.push({ field: "title", message: "Must be a non-empty string" });
  }
  if (
    "description" in payload &&
    (typeof payload.description !== "string" || !payload.description.trim())
  ) {
    errors.push({
      field: "description",
      message: "Must be a non-empty string",
    });
  }
  if ("category" in payload && (typeof payload.category !== "string" || !payload.category.trim())) {
    errors.push({ field: "category", message: "Must be a non-empty string" });
  }
  if (
    "date" in payload &&
    (typeof payload.date !== "string" || Number.isNaN(Date.parse(payload.date)))
  ) {
    errors.push({ field: "date", message: "Must be a valid date" });
  }
  if (
    "location" in payload &&
    (typeof payload.location !== "string" || !payload.location.trim())
  ) {
    errors.push({ field: "location", message: "Must be a non-empty string" });
  }
  if (
    "total_seats" in payload &&
    (typeof payload.total_seats !== "number" ||
      !Number.isInteger(payload.total_seats) ||
      payload.total_seats <= 0)
  ) {
    errors.push({
      field: "total_seats",
      message: "Must be a positive integer",
    });
  }
  if (
    "price" in payload &&
    (typeof payload.price !== "number" ||
      !Number.isFinite(payload.price) ||
      payload.price < 0 ||
      Number(payload.price.toFixed(2)) !== payload.price)
  ) {
    errors.push({
      field: "price",
      message: "Must be a non-negative amount with at most 2 decimals",
    });
  }

  if (errors.length > 0) {
    sendValidationError(res, errors);
    return;
  }

  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const cleanPayload: TEventUpdate = {};
  if (typeof payload.title === "string") {
    cleanPayload.title = payload.title.trim();
  }
  if (typeof payload.description === "string") {
    cleanPayload.description = payload.description.trim();
  }
  if (typeof payload.category === "string") {
    cleanPayload.category = payload.category.trim();
  }
  if (typeof payload.date === "string") {
    cleanPayload.date = payload.date;
  }
  if (typeof payload.location === "string") {
    cleanPayload.location = payload.location.trim();
  }
  if (typeof payload.total_seats === "number") {
    cleanPayload.total_seats = payload.total_seats;
  }
  if (typeof payload.price === "number") {
    cleanPayload.price = payload.price;
  }
  const event = await eventService.updateEventInDB(
    eventId,
    req.user,
    cleanPayload,
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

const deleteEvent = async (req: Request, res: Response) => {
  const eventId = getEventId(req.params.id);
  if (eventId === null) {
    sendValidationError(res, [
      { field: "id", message: "Must be a positive integer" },
    ]);
    return;
  }

  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  await eventService.deleteEventFromDB(eventId, req.user);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
