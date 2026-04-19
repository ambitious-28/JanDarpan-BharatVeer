import bcrypt from 'bcrypt';

async function main() {
  const password = process.argv[2];
  const rounds = Number.parseInt(process.argv[3] || '12', 10);

  if (!password) {
    console.error('Usage: node server/scripts/generate-admin-hash.js <plain_password> [rounds]');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, Number.isFinite(rounds) ? rounds : 12);
  console.log(hash);
}

main().catch((error) => {
  console.error('Failed to generate hash:', error.message);
  process.exit(1);
});
