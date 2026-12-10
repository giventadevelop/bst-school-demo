/**
 * Read-only helpers that query the local Postgres (Docker) for the expected
 * school data, so feature tests can assert what each page should show.
 */
import { spawnSync } from 'child_process';

const CONTAINER = process.env.E2E_DB_CONTAINER || 'adwiise_agent_db-postgresql-1';
const DB = process.env.E2E_DB_NAME || 'adwiise_agent_db';
const USER = process.env.E2E_DB_USER || 'postgres';

let available = null;

/** Run a SELECT and return its rows as objects. Returns null if the DB can't be reached. */
export function dbRows(sql) {
  if (available === false) return null;
  const wrapped = `SELECT coalesce(json_agg(t), '[]'::json) FROM (${sql}) t`;
  const res = spawnSync(
    'docker',
    ['exec', '-i', CONTAINER, 'psql', '-X', '-At', '-v', 'ON_ERROR_STOP=1', '-U', USER, '-d', DB],
    { input: `SET client_encoding = 'UTF8';\n${wrapped};\n`, encoding: 'utf8', timeout: 30000 }
  );
  if (res.error || res.status !== 0) {
    if (available === null) {
      console.warn(`[school-db] Local DB not reachable (${res.error?.message || res.stderr?.trim()}); data checks will be skipped.`);
    }
    available = false;
    return null;
  }
  available = true;
  const out = (res.stdout || '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== 'SET')
    .join('\n')
    .trim();
  return JSON.parse(out || '[]');
}

/** Lower-case ASCII letters/digits only, so curly quotes and spacing don't break matches. */
export function norm(text) {
  return String(text || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
