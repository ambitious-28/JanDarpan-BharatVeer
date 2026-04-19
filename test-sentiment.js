/**
 * Test script for Hugging Face Sentiment Analysis
 * Run with: node test-sentiment.js
 */

import dotenv from 'dotenv';
import { analyzeSentiment } from './server/services/sentiment-analyzer.js';

// Load environment variables from .env file
dotenv.config();

// Test cases covering different scenarios
const testCases = [
  {
    name: 'Positive sentiment',
    text: 'Kejriwal is doing great work for Delhi development'
  },
  {
    name: 'Negative sentiment',
    text: 'I am not happy with BJP policies'
  },
  {
    name: 'Sarcasm detection',
    text: 'Great job ruining everything'
  },
  {
    name: 'Hindi text',
    text: 'Paani ka bahut bura haal hai Delhi mein'
  },
  {
    name: 'Mixed Hinglish',
    text: 'AAP ka performance bahut achcha hai, bijli ka bill kam hogaya'
  },
  {
    name: 'Neutral news',
    text: 'Delhi Assembly session scheduled for next Monday'
  },
  {
    name: 'Water crisis negative',
    text: 'Water shortage continues in Delhi, residents complaining about no supply for 4 days'
  },
  {
    name: 'Development positive',
    text: 'New metro line will improve connectivity and reduce traffic congestion'
  },
  {
    name: 'Corruption issue',
    text: 'Allegations of corruption and bribery in government contracts'
  },
  {
    name: 'Healthcare positive',
    text: 'New hospital opened with excellent medical facilities for Delhi residents'
  }
];

async function runTests() {
  console.log('🧪 Testing Hugging Face Sentiment Analysis\n');
  console.log('━'.repeat(80));

  // Check if API key is set
  if (!process.env.HUGGING_FACE_API_KEY || process.env.HUGGING_FACE_API_KEY === 'your_huggingface_api_key') {
    console.log('⚠️  WARNING: HUGGING_FACE_API_KEY not set in .env file');
    console.log('   Tests will use keyword-based fallback method\n');
    console.log('To get a free API key:');
    console.log('1. Sign up at https://huggingface.co');
    console.log('2. Go to Settings → Access Tokens');
    console.log('3. Create new token with "Read" permission');
    console.log('4. Add to .env: HUGGING_FACE_API_KEY=your_token\n');
    console.log('━'.repeat(80) + '\n');
  }

  let successCount = 0;
  let failureCount = 0;

  for (const testCase of testCases) {
    try {
      console.log(`\n📝 Test: ${testCase.name}`);
      console.log(`   Text: "${testCase.text}"`);

      const result = await analyzeSentiment(testCase.text);

      console.log(`   ✅ Sentiment: ${result.label.toUpperCase()}`);
      console.log(`   📊 Confidence: ${result.confidence}%`);
      console.log(`   🔧 Method: ${result.details.method}`);

      if (result.details.emotion) {
        console.log(`   😊 Emotion: ${result.details.emotion} (${result.details.emotion_confidence}%)`);
      }

      if (result.topics && result.topics.length > 0) {
        console.log(`   🏷️  Topics: ${result.topics.join(', ')}`);
      }

      if (result.details.entities) {
        const { parties, politicians } = result.details.entities;
        if (parties.length > 0) {
          console.log(`   🏛️  Parties: ${parties.join(', ')}`);
        }
        if (politicians.length > 0) {
          console.log(`   👤 Politicians: ${politicians.join(', ')}`);
        }
      }

      successCount++;

    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
      failureCount++;
    }
  }

  console.log('\n' + '━'.repeat(80));
  console.log(`\n📊 Test Results:`);
  console.log(`   ✅ Successful: ${successCount}/${testCases.length}`);
  console.log(`   ❌ Failed: ${failureCount}/${testCases.length}`);

  if (successCount === testCases.length) {
    console.log('\n🎉 All tests passed!\n');
  } else {
    console.log('\n⚠️  Some tests failed. Check the errors above.\n');
  }
}

// Run tests
runTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
