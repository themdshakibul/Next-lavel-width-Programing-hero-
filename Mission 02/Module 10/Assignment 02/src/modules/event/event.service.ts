import { pool } from "../../db";
import type { TEventCreate } from "./event.interface";

const createEventIntoDB = async (payload: TEventCreate) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
    organizer_id,
  } = payload;

  const result = await pool.query(
    `
      INSERT INTO events (
        title,
        description,
        category,
        "date",
        location,
        total_seats,
        available_seats,
        price,
        organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizer_id,
    ],
  );

  return result;
};

const getAllEventsFromDB = async (search?: string) => {
  const result = await pool.query(
    `
      SELECT * FROM events
      WHERE $1::text IS NULL
        OR title ILIKE '%' || $1 || '%'
        OR description ILIKE '%' || $1 || '%'
      ORDER BY created_at DESC
    `,
    [search?.trim() || null],
  );

  return result;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
};
