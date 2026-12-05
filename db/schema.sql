-- Relational schema for the smart parking lot (PostgreSQL).
-- The running app keeps this model in memory; this is the persistent design.

CREATE TYPE spot_size AS ENUM ('SMALL', 'MEDIUM', 'LARGE');
CREATE TYPE vehicle_type AS ENUM ('MOTORCYCLE', 'CAR', 'BUS');
CREATE TYPE ticket_status AS ENUM ('ACTIVE', 'COMPLETED');

CREATE TABLE parking_lot (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  address     TEXT
);

CREATE TABLE floor (
  id          SERIAL PRIMARY KEY,
  lot_id      INT NOT NULL REFERENCES parking_lot(id),
  level       INT NOT NULL,
  UNIQUE (lot_id, level)
);

CREATE TABLE parking_spot (
  id          SERIAL PRIMARY KEY,
  floor_id    INT NOT NULL REFERENCES floor(id),
  number      INT NOT NULL,
  size        spot_size NOT NULL,
  is_occupied BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (floor_id, number)
);
-- Fast lookup of the nearest free spot of a size.
CREATE INDEX idx_free_spots ON parking_spot (size, floor_id, number) WHERE is_occupied = FALSE;

CREATE TABLE vehicle (
  plate        TEXT PRIMARY KEY,
  vehicle_type vehicle_type NOT NULL
);

CREATE TABLE tariff (
  vehicle_type vehicle_type PRIMARY KEY,
  hourly_rate  NUMERIC(10,2) NOT NULL,
  daily_cap    NUMERIC(10,2) NOT NULL,
  grace_minutes INT NOT NULL DEFAULT 15
);

CREATE TABLE parking_ticket (
  id          UUID PRIMARY KEY,
  plate       TEXT NOT NULL REFERENCES vehicle(plate),
  spot_id     INT NOT NULL REFERENCES parking_spot(id),
  entry_time  TIMESTAMPTZ NOT NULL DEFAULT now(),
  exit_time   TIMESTAMPTZ,
  amount      NUMERIC(10,2),
  status      ticket_status NOT NULL DEFAULT 'ACTIVE'
);
-- A vehicle can have only one active ticket, and a spot only one active ticket.
CREATE UNIQUE INDEX one_active_ticket_per_vehicle ON parking_ticket (plate) WHERE status = 'ACTIVE';
CREATE UNIQUE INDEX one_active_ticket_per_spot    ON parking_ticket (spot_id) WHERE status = 'ACTIVE';

-- Concurrency-safe allocation in SQL: lock one free spot, skipping rows other transactions hold.
-- BEGIN;
--   SELECT s.id FROM parking_spot s JOIN floor f ON f.id = s.floor_id
--   WHERE s.is_occupied = FALSE AND s.size = ANY($allowed_sizes)
--   ORDER BY array_position($allowed_sizes, s.size), f.level, s.number
--   LIMIT 1 FOR UPDATE SKIP LOCKED;
--   UPDATE parking_spot SET is_occupied = TRUE WHERE id = $spot_id;
--   INSERT INTO parking_ticket (id, plate, spot_id) VALUES ($id, $plate, $spot_id);
-- COMMIT;
