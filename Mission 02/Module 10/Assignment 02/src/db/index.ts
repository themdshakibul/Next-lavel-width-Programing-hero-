import { Pool } from "pg";
import config from "../config";

export const pool = new Pool({
  connectionString: config.connectingString,
});

export const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'users'
          AND column_name = 'crated_at'
      ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'users'
          AND column_name = 'created_at'
      ) THEN
        ALTER TABLE users RENAME COLUMN crated_at TO created_at;
      END IF;
    END;
    $$
  `);
  await pool.query(`ALTER TABLE users ALTER COLUMN name SET NOT NULL`);
  await pool.query(`
    ALTER TABLE users
    ALTER COLUMN created_at SET DEFAULT NOW(),
    ALTER COLUMN created_at SET NOT NULL,
    ALTER COLUMN updated_at SET DEFAULT NOW(),
    ALTER COLUMN updated_at SET NOT NULL
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(100) NOT NULL,
      "date" TIMESTAMPTZ NOT NULL,
      location TEXT NOT NULL,
      total_seats INT NOT NULL CHECK (total_seats > 0),
      available_seats INT NOT NULL,
      price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
      organizer_id INT NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (available_seats >= 0 AND available_seats <= total_seats)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      attendee_id INT NOT NULL REFERENCES users(id),
      event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'bookings_status_check'
          AND conrelid = 'bookings'::regclass
      ) THEN
        ALTER TABLE bookings
        ADD CONSTRAINT bookings_status_check
        CHECK (status IN ('confirmed', 'cancelled'));
      END IF;
    END;
    $$
  `);

  console.log("Database connected");
};
