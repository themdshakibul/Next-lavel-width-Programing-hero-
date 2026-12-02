import { pool } from "../../db";
import type { TBookingCreate } from "./booking.interface";

export class BookingError extends Error {
  constructor(
    public statusCode: 400 | 403 | 404,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

const createBookingInDB = async (
  attendeeId: number,
  payload: TBookingCreate,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<{
      id: number;
      organizer_id: number;
      date: Date;
      available_seats: number;
    }>(
      `
        SELECT id, organizer_id, "date", available_seats
        FROM events
        WHERE id = $1
        FOR UPDATE
      `,
      [payload.event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new BookingError(404, "Event not found");
    }

    if (event.organizer_id === attendeeId) {
      throw new BookingError(403, "Organizers cannot book their own events");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new BookingError(400, "This event has already passed");
    }

    if (event.available_seats < payload.tickets_booked) {
      throw new BookingError(400, "Sold out or insufficient available seats");
    }

    await client.query(
      `
        UPDATE events
        SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id = $2
      `,
      [payload.tickets_booked, payload.event_id],
    );

    const bookingResult = await client.query(
      `
        INSERT INTO bookings (
          attendee_id,
          event_id,
          tickets_booked,
          total_price,
          status
        )
        SELECT $1, id, $2, price * $2, 'confirmed'
        FROM events
        WHERE id = $3
        RETURNING *
      `,
      [attendeeId, payload.tickets_booked, payload.event_id],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingInDB,
};
