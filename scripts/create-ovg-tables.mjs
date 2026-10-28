import pg from "pg";
import dotenv from "dotenv";
dotenv.config({ path: ".env" });

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await pool.query(`CREATE TABLE IF NOT EXISTS ovg_customers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ovg_customer_number varchar(100) NOT NULL UNIQUE,
    unique_id varchar(100),
    name varchar(255) NOT NULL,
    status varchar(50),
    sex varchar(10),
    birth_date timestamp,
    entry_date timestamp,
    last_entry timestamp,
    job varchar(255),
    nif varchar(50),
    mobile_number varchar(50),
    email varchar(255),
    city varchar(100),
    country varchar(100),
    rfid_cod varchar(100),
    club_cod varchar(50),
    crm_customer_id uuid,
    raw jsonb,
    synced_at timestamp NOT NULL DEFAULT now(),
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS ovg_leads (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ovg_lead_number varchar(100) NOT NULL UNIQUE,
    unique_id varchar(100),
    name varchar(255) NOT NULL,
    sex varchar(10),
    birth_date timestamp,
    entry_date timestamp,
    job varchar(255),
    nif varchar(50),
    mobile_number varchar(50),
    email varchar(255),
    city varchar(100),
    country varchar(100),
    club_cod varchar(50),
    caption_lead_url text,
    raw jsonb,
    synced_at timestamp NOT NULL DEFAULT now(),
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS ovg_sync_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event varchar(50) NOT NULL,
    received_count integer NOT NULL DEFAULT 0,
    created_count integer NOT NULL DEFAULT 0,
    updated_count integer NOT NULL DEFAULT 0,
    error_count integer NOT NULL DEFAULT 0,
    status varchar(20) NOT NULL DEFAULT 'ok',
    message text,
    started_at timestamp NOT NULL DEFAULT now(),
    finished_at timestamp
  )`);
  console.log("done");
  await pool.end();
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
