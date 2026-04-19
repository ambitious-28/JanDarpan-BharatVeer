import pg from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local', override: true });
dotenv.config();

const { Pool } = pg;

async function ensureModerator(pool) {
  const email = 'demo.moderator@gov.in';
  const passwordHash = await bcrypt.hash('Moderator@123', 12);

  const upsert = await pool.query(
    `INSERT INTO moderators (email, password_hash, full_name, designation, ministry, status, activated_at)
     VALUES ($1, $2, $3, $4, $5, 'active', now())
     ON CONFLICT (email)
     DO UPDATE SET
       password_hash = EXCLUDED.password_hash,
       full_name = EXCLUDED.full_name,
       designation = EXCLUDED.designation,
       ministry = EXCLUDED.ministry,
       status = 'active'
     RETURNING id`,
    [email, passwordHash, 'Demo Moderator', 'Joint Secretary', 'Public Affairs'],
  );

  return upsert.rows[0].id;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });

  try {
    const moderatorId = await ensureModerator(pool);
    const activeStartsAt = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const activeEndsAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const scheduledStartsAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const scheduledEndsAt = new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString();

    // Curated from current national-policy conversation (women reservation + delimitation,
    // farmer MSP/procurement, jobs, and urban governance themes).
    const demoPolls = [
      {
        title: 'Should 33% women reservation be implemented without waiting for delimitation?',
        description:
          'A constitutional debate is active around reservation and delimitation sequencing. Share your view on whether reservation should be delinked for immediate rollout.',
        question_type: 'yes_no',
        options: null,
        scope_type: 'all_india',
        results_visibility: 'after_vote',
        starts_at: activeStartsAt,
        ends_at: activeEndsAt,
      },
      {
        title: 'What is the best immediate step to address current farmer concerns?',
        description:
          'Choose one approach that should be prioritised nationally for farmer income stability and procurement confidence.',
        question_type: 'single_mcq',
        options: [
          { id: 'opt_1', text: 'Legal MSP guarantee for notified crops' },
          { id: 'opt_2', text: 'Price-deficiency payment when mandi prices fall below MSP' },
          { id: 'opt_3', text: 'Direct annual income support + targeted procurement reforms' },
          { id: 'opt_4', text: 'Faster procurement payments and mandi logistics first' },
        ],
        scope_type: 'all_india',
        results_visibility: 'after_vote',
        starts_at: activeStartsAt,
        ends_at: activeEndsAt,
      },
      {
        title: 'Which farmer-support actions should be prioritised this season? (Select all)',
        description:
          'Multiple actions can run in parallel. Select all interventions you consider essential this season.',
        question_type: 'multi_mcq',
        options: [
          { id: 'opt_1', text: 'Compensation for unseasonal rain / hail crop damage' },
          { id: 'opt_2', text: 'Strict checks against fertiliser black-marketing and hoarding' },
          { id: 'opt_3', text: 'Time-bound procurement slots and faster payments' },
          { id: 'opt_4', text: 'Lower input costs (diesel, seeds, fertilisers)' },
          { id: 'opt_5', text: 'Expanded irrigation and storage infrastructure' },
        ],
        scope_type: 'all_india',
        results_visibility: 'live',
        starts_at: activeStartsAt,
        ends_at: activeEndsAt,
      },
      {
        title: 'How would you rate youth employment opportunities in your area currently?',
        description:
          'Rate perceived local employment opportunities across government, private, and gig sectors.',
        question_type: 'rating',
        options: {
          min: 1,
          max: 5,
          labels: {
            '1': 'Very poor',
            '3': 'Average',
            '5': 'Very good',
          },
        },
        scope_type: 'all_delhi',
        results_visibility: 'after_close',
        starts_at: activeStartsAt,
        ends_at: activeEndsAt,
      },
      {
        title: 'Which urban governance issue should be top priority in Delhi right now?',
        description:
          'Pick one priority area for immediate administrative focus in the next quarter.',
        question_type: 'single_mcq',
        options: [
          { id: 'opt_1', text: 'Air pollution mitigation and clean mobility' },
          { id: 'opt_2', text: 'Water supply reliability and leakage control' },
          { id: 'opt_3', text: 'Women safety and policing responsiveness' },
          { id: 'opt_4', text: 'Public transport last-mile integration' },
          { id: 'opt_5', text: 'Waste management and local sanitation' },
        ],
        scope_type: 'all_delhi',
        results_visibility: 'after_vote',
        starts_at: activeStartsAt,
        ends_at: activeEndsAt,
      },
      {
        title: 'Should delimitation reforms be preceded by state-wise public consultations?',
        description:
          'This poll asks whether broad consultation should be mandatory before any large electoral boundary redesign.',
        question_type: 'yes_no',
        options: null,
        scope_type: 'all_india',
        results_visibility: 'after_vote',
        starts_at: scheduledStartsAt,
        ends_at: scheduledEndsAt,
      },
    ];

    // Archive stale manual test artifacts so the feed stays clean.
    await pool.query(
      `UPDATE polls
       SET status = 'removed',
           removed_reason = 'legacy_test_cleanup'
       WHERE title ILIKE 'Smoke Test Poll - %'
          OR title = 'debug poll insert'`,
    );

    for (const poll of demoPolls) {
      const existing = await pool.query(
        `SELECT id
         FROM polls
         WHERE moderator_id = $1 AND title = $2
         ORDER BY created_at DESC
         LIMIT 1`,
        [moderatorId, poll.title],
      );

      if (existing.rows.length) {
        const pollId = existing.rows[0].id;
        const votes = await pool.query(
          `SELECT COUNT(*)::int AS count
           FROM votes
           WHERE poll_id = $1`,
          [pollId],
        );

        if (votes.rows[0].count > 0) {
          // Preserve historical integrity if people already voted.
          continue;
        }

        await pool.query(
          `UPDATE polls
           SET description = $2,
               question_type = $3,
               options = $4::jsonb,
               scope_type = $5,
               scope_constituency_ids = NULL,
               results_visibility = $6,
               starts_at = $7,
               ends_at = $8,
               status = CASE
                 WHEN now() < $7::timestamptz THEN 'scheduled'
                 WHEN now() >= $8::timestamptz THEN 'closed'
                 ELSE 'active'
               END
           WHERE id = $1`,
          [
            pollId,
            poll.description,
            poll.question_type,
            poll.options ? JSON.stringify(poll.options) : null,
            poll.scope_type,
            poll.results_visibility,
            poll.starts_at,
            poll.ends_at,
          ],
        );
      } else {
        await pool.query(
          `INSERT INTO polls (
            moderator_id, title, description, question_type, options,
            scope_type, scope_constituency_ids, results_visibility,
            starts_at, ends_at, status
          ) VALUES (
            $1, $2, $3, $4, $5::jsonb,
            $6, NULL, $7, $8, $9,
            CASE
              WHEN now() < $8::timestamptz THEN 'scheduled'
              WHEN now() >= $9::timestamptz THEN 'closed'
              ELSE 'active'
            END
          )`,
          [
            moderatorId,
            poll.title,
            poll.description,
            poll.question_type,
            poll.options ? JSON.stringify(poll.options) : null,
            poll.scope_type,
            poll.results_visibility,
            poll.starts_at,
            poll.ends_at,
          ],
        );
      }
    }

    console.log(`Demo polls seeded successfully (${demoPolls.length} polls).`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Failed to seed demo polls:', error.message);
  process.exit(1);
});
