import pg from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local', override: true });
dotenv.config();

const { Pool } = pg;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const adminEmail = process.env.ADMIN_EMAIL;
  const plainPassword = process.argv[2] || process.env.ADMIN_PASSWORD || '';
  const explicitHash = process.env.ADMIN_PASSWORD_HASH || '';

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }
  if (!adminEmail) {
    throw new Error('ADMIN_EMAIL is required');
  }
  if (!plainPassword && !explicitHash) {
    throw new Error('Provide ADMIN_PASSWORD_HASH in env, or pass plaintext as CLI arg / ADMIN_PASSWORD');
  }

  const passwordHash = explicitHash || (await bcrypt.hash(plainPassword, 12));
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });

  try {
    const result = await pool.query(
      `INSERT INTO admin_users (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (email)
       DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING id, email`,
      [adminEmail.toLowerCase(), passwordHash],
    );

    console.log(`Seeded admin user: ${result.rows[0].email} (${result.rows[0].id})`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Failed to seed admin user:', error.message);
  process.exit(1);
});
