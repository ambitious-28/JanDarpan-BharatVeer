/**
 * Backfill Emotion Data Script
 *
 * Re-processes existing news articles and YouTube comments
 * with Hugging Face emotion detection
 *
 * Run with: node scripts/backfill-emotions.js
 */

import dotenv from 'dotenv';
import pg from 'pg';
import { analyzeText } from '../server/services/huggingface-client.js';

// Load environment variables
dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function backfillNewsArticles() {
  console.log('\n📰 Backfilling emotion data for news articles...\n');

  try {
    // Get articles without emotion data
    const result = await pool.query(`
      SELECT id, title, content, sentiment_details
      FROM news_articles
      WHERE sentiment_details->>'emotion' IS NULL
        OR sentiment_details->>'emotion' = ''
      ORDER BY published_at DESC
      LIMIT 100
    `);

    console.log(`Found ${result.rows.length} articles to process\n`);

    let processed = 0;
    let errors = 0;

    for (const article of result.rows) {
      try {
        // Combine title and content for analysis
        const text = `${article.title} ${article.content || ''}`.substring(0, 500);

        // Analyze with Hugging Face
        const analysis = await analyzeText(text, { includeEmotion: true });

        // Update sentiment_details
        const existingDetails = article.sentiment_details || {};
        const updatedDetails = {
          ...existingDetails,
          emotion: analysis.emotion,
          emotion_confidence: analysis.emotion_confidence,
          emotion_score: analysis.emotion_score,
          all_emotions: analysis.all_emotions,
          method: 'huggingface',
          model: analysis.model_used,
          backfilled_at: new Date().toISOString()
        };

        await pool.query(`
          UPDATE news_articles
          SET sentiment_details = $1
          WHERE id = $2
        `, [JSON.stringify(updatedDetails), article.id]);

        processed++;
        console.log(`✅ [${processed}/${result.rows.length}] ${article.title.substring(0, 50)}... → ${analysis.emotion} (${analysis.emotion_confidence}%)`);

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));

      } catch (err) {
        errors++;
        console.error(`❌ Error processing article ${article.id}:`, err.message);
      }
    }

    console.log(`\n📰 News articles: ${processed} processed, ${errors} errors\n`);
    return { processed, errors };

  } catch (error) {
    console.error('Error backfilling news articles:', error);
    throw error;
  }
}

async function backfillYouTubeComments() {
  console.log('\n📺 Backfilling emotion data for YouTube comments...\n');

  try {
    // Get comments without emotion data
    const result = await pool.query(`
      SELECT id, content, sentiment_details
      FROM social_media_mentions
      WHERE platform = 'youtube'
        AND (sentiment_details->>'emotion' IS NULL OR sentiment_details->>'emotion' = '')
      ORDER BY posted_at DESC
      LIMIT 200
    `);

    console.log(`Found ${result.rows.length} comments to process\n`);

    let processed = 0;
    let errors = 0;

    for (const comment of result.rows) {
      try {
        // Analyze with Hugging Face
        const analysis = await analyzeText(comment.content || '', { includeEmotion: true });

        // Update sentiment_details
        const existingDetails = comment.sentiment_details || {};
        const updatedDetails = {
          ...existingDetails,
          emotion: analysis.emotion,
          emotion_confidence: analysis.emotion_confidence,
          emotion_score: analysis.emotion_score,
          all_emotions: analysis.all_emotions,
          method: 'huggingface',
          model: analysis.model_used,
          backfilled_at: new Date().toISOString()
        };

        await pool.query(`
          UPDATE social_media_mentions
          SET sentiment_details = $1
          WHERE id = $2
        `, [JSON.stringify(updatedDetails), comment.id]);

        processed++;
        if (processed % 10 === 0) {
          console.log(`✅ Processed ${processed}/${result.rows.length} comments...`);
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 150));

      } catch (err) {
        errors++;
        console.error(`❌ Error processing comment ${comment.id}:`, err.message);
      }
    }

    console.log(`\n📺 YouTube comments: ${processed} processed, ${errors} errors\n`);
    return { processed, errors };

  } catch (error) {
    console.error('Error backfilling YouTube comments:', error);
    throw error;
  }
}

async function main() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  🎭 Emotion Backfill Script');
  console.log('  Re-processing existing data with Hugging Face AI');
  console.log('═══════════════════════════════════════════════════════\n');

  // Check if API key is set
  if (!process.env.HUGGING_FACE_API_KEY || process.env.HUGGING_FACE_API_KEY === 'your_huggingface_api_key') {
    console.error('❌ HUGGING_FACE_API_KEY not set in .env file');
    console.error('   Please add your Hugging Face API key first');
    process.exit(1);
  }

  console.log('✅ Hugging Face API key found');

  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('✅ Database connected\n');

    // Backfill news articles
    const newsResult = await backfillNewsArticles();

    // Backfill YouTube comments
    const youtubeResult = await backfillYouTubeComments();

    // Summary
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('  📊 Backfill Complete!');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`  News articles: ${newsResult.processed} processed`);
    console.log(`  YouTube comments: ${youtubeResult.processed} processed`);
    console.log(`  Total errors: ${newsResult.errors + youtubeResult.errors}`);
    console.log('═══════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
