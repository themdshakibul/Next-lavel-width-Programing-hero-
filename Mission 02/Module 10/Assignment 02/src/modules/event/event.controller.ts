import type { Request, Response } from "express";
import { eventService } from "./event.service";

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

export const eventController = {
  createEvent,
  getAllEvents,
};
