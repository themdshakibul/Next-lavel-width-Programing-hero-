import { pool } from "../../db";
import type { TEventCreate, TEventUpdate } from "./event.interface";

export class EventUpdateError extends Error {
  constructor(
    public statusCode: 400 | 403 | 404,
    message: string,
  ) {
    super(message);
    this.name = "EventUpdateError";
  }
}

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

const updateEventInDB = async (
  eventId: number,
  organizerId: number,
  payload: TEventUpdate,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );

    if (eventResult.rowCount === 0) {
      throw new EventUpdateError(404, "Event not found");
    }

    if (eventResult.rows[0].organizer_id !== organizerId) {
      throw new EventUpdateError(403, "You are not the organizer of this event");
    }

    const fields: Array<keyof TEventUpdate> = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];
    const values: unknown[] = [];
    const assignments: string[] = [];

    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(payload, field)) {
        values.push(payload[field]);
        assignments.push(`${field === "date" ? '"date"' : field} = $${values.length}`);
      }
    }

    if (payload.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: number }>(
        `
          SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
          FROM bookings
          WHERE event_id = $1 AND status = 'confirmed'
        `,
        [eventId],
      );
      const soldRow = soldResult.rows[0];

      if (!soldRow) {
        throw new Error("Failed to count confirmed tickets");
      }

      const sold = soldRow.sold;

      if (payload.total_seats < sold) {
        throw new EventUpdateError(
          400,
          "Total seats cannot be lower than the number of confirmed tickets sold",
        );
      }

      values.push(payload.total_seats - sold);
      assignments.push(`available_seats = $${values.length}`);
    }

    values.push(eventId);
    const result = await client.query(
      `
        UPDATE events
        SET ${assignments.join(", ")}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
      `,
      values,
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  updateEventInDB,
};
