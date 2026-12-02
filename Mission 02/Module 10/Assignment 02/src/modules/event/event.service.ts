import { pool } from "../../db";
import { AppError } from "../../utils/app-error";
import type { TEventCreate, TEventUpdate } from "./event.interface";

type TEventActor = {
  id: number;
  role: "attendee" | "organizer";
};

const createEventIntoDB = async (
  payload: TEventCreate,
  organizerId: number,
) => {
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
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.price,
      organizerId,
    ],
  );

  return result.rows[0];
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

  return result.rows;
};

const getSingleEventFromDB = async (eventId: number) => {
  const result = await pool.query(
    `
      SELECT
        e.*,
        json_build_object(
          'id', u.id,
          'name', u.name,
          'email', u.email
        ) AS organizer
      FROM events e
      JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1
    `,
    [eventId],
  );

  return result.rows[0];
};

const assertEventOwner = (event: { organizer_id: number }, actor: TEventActor) => {
  if (actor.role !== "organizer" || event.organizer_id !== actor.id) {
    throw new AppError(403, "You are not the organizer of this event");
  }
};

const updateEventInDB = async (
  eventId: number,
  actor: TEventActor,
  payload: TEventUpdate,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    assertEventOwner(event, actor);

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
        assignments.push(
          `${field === "date" ? '"date"' : field} = $${values.length}`,
        );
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

      if (payload.total_seats < soldRow.sold) {
        throw new AppError(
          400,
          "Total seats cannot be lower than the number of confirmed tickets sold",
        );
      }

      values.push(payload.total_seats - soldRow.sold);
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

const deleteEventFromDB = async (eventId: number, actor: TEventActor) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    assertEventOwner(event, actor);

    const bookingResult = await client.query<{
      has_confirmed_bookings: boolean;
    }>(
      `
        SELECT EXISTS (
          SELECT 1
          FROM bookings
          WHERE event_id = $1 AND status = 'confirmed'
        ) AS has_confirmed_bookings
      `,
      [eventId],
    );
    const bookingRow = bookingResult.rows[0];

    if (!bookingRow) {
      throw new Error("Failed to check event bookings");
    }

    if (bookingRow.has_confirmed_bookings) {
      throw new AppError(400, "Events with confirmed bookings cannot be deleted");
    }

    await client.query(`DELETE FROM bookings WHERE event_id = $1`, [eventId]);
    await client.query(`DELETE FROM events WHERE id = $1`, [eventId]);
    await client.query("COMMIT");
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
  getSingleEventFromDB,
  updateEventInDB,
  deleteEventFromDB,
};
