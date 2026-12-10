#!/usr/bin/env node
/**
 * Load (or remove) the demo data the school feature suite needs, for tenant
 * bst_demo_school_14 only, into the local Postgres running in Docker.
 *
 * Usage:
 *   node TestSprite/tools/seed-bst-demo-data.js            # add / refresh demo rows
 *   node TestSprite/tools/seed-bst-demo-data.js --remove   # delete only the "[Demo]" rows
 *
 * Env overrides:
 *   E2E_DB_CONTAINER (default adwiise_agent_db-postgresql-1)
 *   E2E_DB_NAME      (default adwiise_agent_db)
 *   E2E_DB_USER      (default postgres)
 */
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_DIR = path.join(__dirname, '..', 'seed');
const remove = process.argv.includes('--remove');
const file = path.join(SEED_DIR, remove ? 'bst_demo_school_14_remove.sql' : 'bst_demo_school_14_seed.sql');

const container = process.env.E2E_DB_CONTAINER || 'adwiise_agent_db-postgresql-1';
const db = process.env.E2E_DB_NAME || 'adwiise_agent_db';
const user = process.env.E2E_DB_USER || 'postgres';

const sql = fs.readFileSync(file, 'utf8');
console.log(`[seed] ${remove ? 'Removing' : 'Loading'} demo data for bst_demo_school_14 from ${path.basename(file)}`);
const result = spawnSync(
  'docker',
  ['exec', '-i', container, 'psql', '-v', 'ON_ERROR_STOP=1', '-U', user, '-d', db],
  { input: sql, encoding: 'utf8' }
);
if (result.error) {
  console.error(`[seed] Could not run docker: ${result.error.message}`);
  process.exit(1);
}
process.stdout.write(result.stdout || '');
if (result.status !== 0) {
  process.stderr.write(result.stderr || '');
  console.error(`[seed] psql exited with ${result.status}`);
  process.exit(result.status || 1);
}
console.log('[seed] Done');
