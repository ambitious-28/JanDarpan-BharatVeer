import pg from 'pg';
import fs from 'fs';

const { Pool } = pg;

// Read DATABASE_URL from .env file
function getDatabaseUrl() {
  try {
    const envContent = fs.readFileSync('.env', 'utf8');
    const match = envContent.match(/DATABASE_URL=(.*)/);
    return match ? match[1].trim() : null;
  } catch (error) {
    console.error('Could not read .env file');
    return null;
  }
}

async function runMigration(migrationFile) {
  const DATABASE_URL = getDatabaseUrl();

  if (!DATABASE_URL) {
    throw new Error('DATABASE_URL not found in .env file');
  }

  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log(`🚀 Running migration: ${migrationFile}`);

    const sql = fs.readFileSync(migrationFile, 'utf8');

    await pool.query(sql);

    console.log(`✅ Migration completed successfully!`);
  } catch (error) {
    console.error(`❌ Migration failed:`, error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

// Get migration file from command line argument
const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error('Usage: node run-migration.js <migration-file.sql>');
  process.exit(1);
}

runMigration(migrationFile).catch(err => {
  console.error(err);
  process.exit(1);
});
