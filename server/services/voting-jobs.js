import cron from 'node-cron';
import { pool } from '../api-server.js';

async function syncPollStatuses() {
  await pool.query(`
    UPDATE polls
    SET status = CASE
      WHEN status = 'removed' THEN 'removed'
      WHEN now() < starts_at THEN 'scheduled'
      WHEN now() >= starts_at AND now() < ends_at THEN 'active'
      ELSE 'closed'
    END
    WHERE status <> 'removed'
  `);
}

async function cleanupOtpChallenges() {
  await pool.query(`DELETE FROM otp_challenges WHERE expires_at < now()`);
}

export function startVotingJobs() {
  console.log('🎯 Initializing voting subsystem jobs...');

  setTimeout(() => {
    syncPollStatuses().catch((err) => console.error('[voting-jobs] poll sync failed:', err.message));
    cleanupOtpChallenges().catch((err) => console.error('[voting-jobs] otp cleanup failed:', err.message));
  }, 3000);

  cron.schedule('* * * * *', () => {
    syncPollStatuses().catch((err) => console.error('[voting-jobs] poll sync failed:', err.message));
  });

  cron.schedule('*/10 * * * *', () => {
    cleanupOtpChallenges().catch((err) => console.error('[voting-jobs] otp cleanup failed:', err.message));
  });

  console.log('✅ Voting jobs started (poll sync: 1 min, OTP cleanup: 10 min)');
}

