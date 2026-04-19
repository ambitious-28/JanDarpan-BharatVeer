# Database Setup Guide

## Quick Start

### 1. Create Neon Database

1. Go to [neon.tech](https://neon.tech) and sign up
2. Click "Create Project"
3. Name: `political-intelligence-platform`
4. Region: **AWS Asia Pacific (Mumbai)** (for low latency to India)
5. Copy the connection string

### 2. Configure Environment

Create `.env` file in the project root:

```bash
DATABASE_URL=postgresql://user:password@ep-xxx.region.aws.neon.tech/dbname?sslmode=require
API_PORT=3002
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 3. Run Database Setup

Connect to your Neon database and run the schema:

```bash
# Using psql
psql $DATABASE_URL -f database/schema.sql

# Or using Neon console SQL Editor
# Copy contents of database/schema.sql and paste into Neon SQL Editor
```

### 4. Seed Data

```bash
# Seed constituencies
psql $DATABASE_URL -f database/seeds/002_seed_constituencies.sql
```

### 5. Verify Setup

```bash
# Connect to database
psql $DATABASE_URL

# Check tables
\dt

# Verify constituencies
SELECT COUNT(*) FROM constituencies;
-- Should return: 70

# List all tables
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

## Database Schema

### Tables Created:

1. **constituencies** - 70 Delhi Assembly seats
2. **booths** - Polling booth locations
3. **sentiment_reports** - Aggregated sentiment scores
4. **social_media_mentions** - Raw social media data
5. **news_articles** - News monitoring
6. **civic_reports** - Field feedback/complaints
7. **political_events** - Rallies, speeches, policies
8. **event_sentiment_impact** - Event impact analysis
9. **users** - User management
10. **user_sessions** - Session management
11. **ai_insights** - AI-generated insights

### Indexes:

- 15+ optimized indexes for fast queries
- Full-text search on content
- Time-based indexes for historical queries

## Sample Queries

### Get all constituencies by district

```sql
SELECT name, district, party, total_voters
FROM constituencies
WHERE district = 'North Delhi'
ORDER BY name;
```

### Check sentiment data

```sql
SELECT
  c.name,
  sr.sentiment_score,
  sr.positive_pct,
  sr.negative_pct,
  sr.recorded_at
FROM sentiment_reports sr
JOIN constituencies c ON sr.constituency_id = c.id
WHERE sr.recorded_at > NOW() - INTERVAL '24 hours'
ORDER BY sr.sentiment_score DESC;
```

### Get recent civic reports

```sql
SELECT
  cr.category,
  cr.severity,
  cr.description,
  c.name as constituency,
  cr.reported_at
FROM civic_reports cr
JOIN constituencies c ON cr.constituency_id = c.id
WHERE cr.status = 'open'
ORDER BY cr.reported_at DESC
LIMIT 10;
```

## Migrations

### Creating a New Migration

1. Create file: `database/migrations/00X_description.sql`
2. Write SQL statements
3. Run: `psql $DATABASE_URL -f database/migrations/00X_description.sql`

### Rollback (if needed)

Write a corresponding down migration or use database snapshots in Neon.

## Backup & Restore

### Neon Automatic Backups

Neon provides automatic backups. No manual backup needed for development.

### Manual Backup

```bash
pg_dump $DATABASE_URL > backup.sql
```

### Restore

```bash
psql $DATABASE_URL < backup.sql
```

## Troubleshooting

### Connection Issues

```bash
# Test connection
psql $DATABASE_URL -c "SELECT NOW();"
```

### SSL Issues

Make sure your connection string includes `?sslmode=require`

### Table Already Exists

Schema uses `CREATE TABLE IF NOT EXISTS`, so safe to run multiple times.

### Check Database Size

```sql
SELECT pg_size_pretty(pg_database_size(current_database()));
```

## Performance Tips

1. **Indexes are already optimized** for common queries
2. **Use WHERE clauses** on indexed columns (constituency_id, recorded_at)
3. **Limit results** for large datasets
4. **Use prepared statements** in your code

## Next Steps

After database setup:

1. Start API server: `npm run api`
2. Test health endpoint: `curl http://localhost:3002/health`
3. Query constituencies: `curl http://localhost:3002/api/constituencies`

See main README.md for complete setup instructions.
