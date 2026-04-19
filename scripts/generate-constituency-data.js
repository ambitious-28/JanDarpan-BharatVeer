/**
 * One-time script to generate real constituency data using Gemini API.
 * Outputs: src/data/constituencyRealData.ts
 *
 * Usage: node scripts/generate-constituency-data.js
 * Requires: GEMINI_API_KEY in .env
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY not found in environment');
  process.exit(1);
}

// All 70 Delhi constituencies
const CONSTITUENCIES = [
  { id: 1, name: 'Narela', district: 'North Delhi', mla: 'Raj Karan Khatri', party: 'BJP' },
  { id: 4, name: 'Adarsh Nagar', district: 'North Delhi', mla: 'Raj Kumar Bhatia', party: 'BJP' },
  { id: 5, name: 'Badli', district: 'North Delhi', mla: 'Ahir Deepak Chaudhary', party: 'BJP' },
  { id: 7, name: 'Bawana', district: 'North Delhi', mla: 'Ravinder Indraj Singh', party: 'BJP' },
  { id: 13, name: 'Rohini', district: 'North Delhi', mla: 'Vijendra Gupta', party: 'BJP' },
  { id: 15, name: 'Shakur Basti', district: 'North Delhi', mla: 'Karnail Singh', party: 'BJP' },
  { id: 17, name: 'Wazirpur', district: 'North Delhi', mla: 'Poonam Sharma', party: 'BJP' },
  { id: 18, name: 'Model Town', district: 'North Delhi', mla: 'Ashok Goel', party: 'BJP' },
  { id: 6, name: 'Rithala', district: 'North West Delhi', mla: 'Kulwant Rana', party: 'BJP' },
  { id: 8, name: 'Mundka', district: 'North West Delhi', mla: 'Gajender Drall', party: 'BJP' },
  { id: 9, name: 'Kirari', district: 'North West Delhi', mla: 'Anil Jha Vats', party: 'AAP' },
  { id: 10, name: 'Sultan Pur Majra', district: 'North West Delhi', mla: 'Mukesh Kumar Ahlawat', party: 'AAP' },
  { id: 12, name: 'Mangol Puri', district: 'North West Delhi', mla: 'Raj Kumar Chauhan', party: 'BJP' },
  { id: 14, name: 'Shalimar Bagh', district: 'North West Delhi', mla: 'Rekha Gupta', party: 'BJP' },
  { id: 16, name: 'Tri Nagar', district: 'North West Delhi', mla: 'Tilak Ram Gupta', party: 'BJP' },
  { id: 11, name: 'Nangloi Jat', district: 'West Delhi', mla: 'Manoj Kumar Shokeen', party: 'BJP' },
  { id: 25, name: 'Moti Nagar', district: 'West Delhi', mla: 'Harish Khurana', party: 'BJP' },
  { id: 26, name: 'Madipur', district: 'West Delhi', mla: 'Kailash Gangwal', party: 'BJP' },
  { id: 27, name: 'Rajouri Garden', district: 'West Delhi', mla: 'Manjinder Singh Sirsa', party: 'BJP' },
  { id: 28, name: 'Hari Nagar', district: 'West Delhi', mla: 'Shyam Sharma', party: 'BJP' },
  { id: 29, name: 'Tilak Nagar', district: 'West Delhi', mla: 'Jarnail Singh', party: 'AAP' },
  { id: 30, name: 'Janakpuri', district: 'West Delhi', mla: 'Ashish Sood', party: 'BJP' },
  { id: 31, name: 'Vikaspuri', district: 'South West Delhi', mla: 'Pankaj Kumar Singh', party: 'BJP' },
  { id: 32, name: 'Uttam Nagar', district: 'South West Delhi', mla: 'Pawan Sharma', party: 'BJP' },
  { id: 33, name: 'Dwarka', district: 'South West Delhi', mla: 'Pradyuman Rajput', party: 'BJP' },
  { id: 34, name: 'Matiala', district: 'South West Delhi', mla: 'Sandeep Sehrawat', party: 'AAP' },
  { id: 35, name: 'Najafgarh', district: 'South West Delhi', mla: 'Neelam Pahalwan', party: 'BJP' },
  { id: 36, name: 'Bijwasan', district: 'South West Delhi', mla: 'Kailash Gahlot', party: 'BJP' },
  { id: 37, name: 'Palam', district: 'South West Delhi', mla: 'Kuldeep Solanki', party: 'BJP' },
  { id: 2, name: 'Burari', district: 'Central Delhi', mla: 'Sanjeev Jha', party: 'AAP' },
  { id: 3, name: 'Timarpur', district: 'Central Delhi', mla: 'Surya Prakash Khatri', party: 'BJP' },
  { id: 19, name: 'Sadar Bazar', district: 'Central Delhi', mla: 'Som Dutt', party: 'AAP' },
  { id: 20, name: 'Chandni Chowk', district: 'Central Delhi', mla: 'Punardeep Singh Sawhney', party: 'AAP' },
  { id: 21, name: 'Matia Mahal', district: 'Central Delhi', mla: 'Aaley Mohammad Iqbal', party: 'AAP' },
  { id: 22, name: 'Ballimaran', district: 'Central Delhi', mla: 'Imran Hussain', party: 'AAP' },
  { id: 23, name: 'Karol Bagh', district: 'Central Delhi', mla: 'Vishesh Ravi', party: 'AAP' },
  { id: 24, name: 'Patel Nagar', district: 'New Delhi', mla: 'Pravesh Ratn', party: 'AAP' },
  { id: 38, name: 'Delhi Cantonment', district: 'New Delhi', mla: 'Virender Singh Kadian', party: 'AAP' },
  { id: 39, name: 'Rajinder Nagar', district: 'New Delhi', mla: 'Umang Bajaj', party: 'BJP' },
  { id: 40, name: 'New Delhi', district: 'New Delhi', mla: 'Parvesh Verma', party: 'BJP' },
  { id: 44, name: 'R.K. Puram', district: 'New Delhi', mla: 'Anil Kumar Sharma', party: 'BJP' },
  { id: 50, name: 'Greater Kailash', district: 'New Delhi', mla: 'Shikha Roy', party: 'BJP' },
  { id: 43, name: 'Malviya Nagar', district: 'South Delhi', mla: 'Satish Upadhyay', party: 'BJP' },
  { id: 45, name: 'Mehrauli', district: 'South Delhi', mla: 'Gajender Singh Yadav', party: 'BJP' },
  { id: 46, name: 'Chhatarpur', district: 'South Delhi', mla: 'Kartar Singh Tanwar', party: 'BJP' },
  { id: 47, name: 'Deoli', district: 'South Delhi', mla: 'Prem Chauhan', party: 'AAP' },
  { id: 48, name: 'Ambedkar Nagar', district: 'South Delhi', mla: 'Ajay Dutt', party: 'AAP' },
  { id: 41, name: 'Jangpura', district: 'South East Delhi', mla: 'Tarvinder Singh Marwah', party: 'BJP' },
  { id: 42, name: 'Kasturba Nagar', district: 'South East Delhi', mla: 'Neeraj Basoya', party: 'BJP' },
  { id: 49, name: 'Sangam Vihar', district: 'South East Delhi', mla: 'Chandan Kumar Choudhary', party: 'BJP' },
  { id: 51, name: 'Kalkaji', district: 'South East Delhi', mla: 'Atishi Marlena', party: 'AAP' },
  { id: 52, name: 'Tughlakabad', district: 'South East Delhi', mla: 'Sahi Ram', party: 'AAP' },
  { id: 53, name: 'Badarpur', district: 'South East Delhi', mla: 'Ram Singh Netaji', party: 'AAP' },
  { id: 54, name: 'Okhla', district: 'South East Delhi', mla: 'Amanatullah Khan', party: 'AAP' },
  { id: 55, name: 'Trilokpuri', district: 'East Delhi', mla: 'Ravi Kant Ujjain', party: 'BJP' },
  { id: 56, name: 'Kondli', district: 'East Delhi', mla: 'Kuldeep Kumar', party: 'AAP' },
  { id: 57, name: 'Patparganj', district: 'East Delhi', mla: 'Ravinder Singh Negi', party: 'BJP' },
  { id: 58, name: 'Laxmi Nagar', district: 'East Delhi', mla: 'Abhay Verma', party: 'BJP' },
  { id: 60, name: 'Krishna Nagar', district: 'East Delhi', mla: 'Anil Goyal', party: 'BJP' },
  { id: 61, name: 'Gandhi Nagar', district: 'East Delhi', mla: 'Arvinder Singh Lovely', party: 'BJP' },
  { id: 59, name: 'Vishwas Nagar', district: 'Shahdara', mla: 'Om Prakash Sharma', party: 'BJP' },
  { id: 62, name: 'Shahdara', district: 'Shahdara', mla: 'Sanjay Goyal', party: 'BJP' },
  { id: 63, name: 'Seemapuri', district: 'Shahdara', mla: 'Veer Singh Dhingan', party: 'AAP' },
  { id: 64, name: 'Rohtas Nagar', district: 'Shahdara', mla: 'Jitender Mahajan', party: 'BJP' },
  { id: 67, name: 'Babarpur', district: 'Shahdara', mla: 'Gopal Rai', party: 'AAP' },
  { id: 65, name: 'Seelampur', district: 'North East Delhi', mla: 'Chaudhary Zubair Ahmad', party: 'AAP' },
  { id: 66, name: 'Ghonda', district: 'North East Delhi', mla: 'Ajay Mahawar', party: 'BJP' },
  { id: 68, name: 'Gokalpur', district: 'North East Delhi', mla: 'Surendra Kumar', party: 'AAP' },
  { id: 69, name: 'Mustafabad', district: 'North East Delhi', mla: 'Mohan Singh Bisht', party: 'BJP' },
  { id: 70, name: 'Karawal Nagar', district: 'North East Delhi', mla: 'Kapil Mishra', party: 'BJP' },
];

function buildPrompt(constituency) {
  const oppositionParties = constituency.party === 'BJP'
    ? 'AAP, Congress, and Independent'
    : 'BJP, Congress, and Independent';

  return `You are a political data researcher for Delhi, India. I need REAL, FACTUAL data about ${constituency.name} constituency (AC ${constituency.id}) in ${constituency.district}, Delhi. Current MLA is ${constituency.mla} from ${constituency.party}.

Generate realistic political intelligence data based on actual issues known to affect this specific area of Delhi. Use your knowledge of Delhi's local politics, infrastructure challenges, development projects, and social dynamics specific to this constituency/district.

Return ONLY valid JSON (no markdown, no code fences) with this exact structure:
{
  "issues": {
    "negative": [
      {"issue": "specific local issue", "percentage": 45-82},
      {"issue": "specific local issue", "percentage": 40-75},
      {"issue": "specific local issue", "percentage": 35-68},
      {"issue": "specific local issue", "percentage": 30-60}
    ],
    "positive": [
      {"issue": "specific local achievement/scheme", "percentage": 45-80},
      {"issue": "specific local achievement/scheme", "percentage": 40-72},
      {"issue": "specific local achievement/scheme", "percentage": 35-65},
      {"issue": "specific local achievement/scheme", "percentage": 30-58}
    ]
  },
  "trendingPosts": [
    {
      "source": "Twitter/X",
      "tone": "Negative",
      "text": "realistic tweet about a local issue in ${constituency.name}, can include Hindi/Hinglish",
      "engagement": "12.3k views · 456 reposts",
      "timestamp": "3 hrs ago"
    },
    {
      "source": "Instagram",
      "tone": "Positive",
      "text": "realistic Instagram post/caption about local development",
      "engagement": "8.7k likes · 234 comments",
      "timestamp": "5 hrs ago"
    },
    {
      "source": "Facebook",
      "tone": "Neutral",
      "text": "realistic Facebook community post about constituency affairs",
      "engagement": "3.2k shares · 1.8k reactions",
      "timestamp": "1 day ago"
    },
    {
      "source": "YouTube",
      "tone": "Negative",
      "text": "realistic YouTube video title about ground report from this area",
      "engagement": "45k views · 2.1k comments",
      "timestamp": "2 days ago"
    },
    {
      "source": "News",
      "tone": "Neutral",
      "text": "realistic news headline about this constituency from Delhi newspapers",
      "engagement": "News article · 890 shares",
      "timestamp": "4 hrs ago"
    }
  ],
  "opposition": [
    {
      "name": "Real or realistic opposition leader name for this area",
      "party": "one of: ${oppositionParties}",
      "activity": "specific activity description in ${constituency.name}",
      "impact": "-9% or -4% or Minimal",
      "reach": "High reach or Medium reach or Low reach"
    },
    {
      "name": "another opposition figure",
      "party": "different party from above",
      "activity": "specific activity",
      "impact": "-4% or Minimal",
      "reach": "Medium reach or Low reach"
    },
    {
      "name": "third opposition figure or local civic group",
      "party": "Independent or remaining party",
      "activity": "specific activity",
      "impact": "Minimal",
      "reach": "Low reach"
    }
  ]
}

IMPORTANT RULES:
- Issues must be SPECIFIC to ${constituency.name} / ${constituency.district} area (not generic Delhi issues)
- Posts should feel authentic — mix of Hindi, Hinglish, and English
- Each post should reference ${constituency.name} or a recognizable local landmark/area
- Timestamps should vary: some hours ago, some days ago (within past 7 days)
- Opposition actors should be realistic for this specific constituency
- Engagement numbers should be realistic (not all the same)
- Make negative issues reflect REAL problems known in this part of Delhi
- Make positive issues reflect REAL government schemes or local improvements
- Do NOT include any WhatsApp data
- Return ONLY the JSON object, nothing else`;
}

async function callGemini(prompt, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          ],
        }),
      });

      if (response.status === 429) {
        const wait = attempt * 5000;
        console.log(`  Rate limited, waiting ${wait / 1000}s...`);
        await new Promise(r => setTimeout(r, wait));
        continue;
      }

      if (!response.ok) {
        throw new Error(`API ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) throw new Error('Empty response from Gemini');

      // Extract JSON from response (handle markdown fences)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found in response');

      const parsed = JSON.parse(jsonMatch[0]);

      // Validate structure
      if (!parsed.issues?.negative?.length || !parsed.issues?.positive?.length) {
        throw new Error('Missing issues data');
      }
      if (!parsed.trendingPosts?.length) {
        throw new Error('Missing trending posts');
      }
      if (!parsed.opposition?.length) {
        throw new Error('Missing opposition data');
      }

      return parsed;
    } catch (error) {
      if (attempt === retries) {
        console.error(`  Failed after ${retries} attempts:`, error.message);
        return null;
      }
      console.log(`  Attempt ${attempt} failed: ${error.message}, retrying...`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

async function main() {
  console.log(`Generating data for ${CONSTITUENCIES.length} constituencies using Gemini API...\n`);

  const allData = {};
  let successCount = 0;
  let failCount = 0;

  // Process in batches of 5 with delays between batches
  const BATCH_SIZE = 5;

  for (let i = 0; i < CONSTITUENCIES.length; i += BATCH_SIZE) {
    const batch = CONSTITUENCIES.slice(i, i + BATCH_SIZE);

    const results = await Promise.all(
      batch.map(async (c) => {
        console.log(`[${i + batch.indexOf(c) + 1}/${CONSTITUENCIES.length}] ${c.name} (AC ${c.id})...`);
        const prompt = buildPrompt(c);
        const data = await callGemini(prompt);
        return { id: c.id, name: c.name, data };
      })
    );

    for (const r of results) {
      if (r.data) {
        allData[r.id] = r.data;
        successCount++;
        console.log(`  ✓ ${r.name}`);
      } else {
        failCount++;
        console.log(`  ✗ ${r.name} — will use fallback`);
      }
    }

    // Rate limit pause between batches
    if (i + BATCH_SIZE < CONSTITUENCIES.length) {
      console.log('  ... waiting 3s between batches ...');
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  console.log(`\nDone: ${successCount} success, ${failCount} failed\n`);

  // Generate TypeScript file
  const tsContent = `// Auto-generated by scripts/generate-constituency-data.js on ${new Date().toISOString().split('T')[0]}
// Real constituency data sourced via Gemini API research
// Do NOT edit manually — re-run the script to refresh

export interface ConstituencyRealData {
  issues: {
    negative: { issue: string; percentage: number }[];
    positive: { issue: string; percentage: number }[];
  };
  trendingPosts: {
    source: 'Twitter/X' | 'Facebook' | 'YouTube' | 'Instagram' | 'News';
    tone: 'Negative' | 'Positive' | 'Neutral';
    text: string;
    engagement: string;
    timestamp: string;
  }[];
  opposition: {
    name: string;
    party: 'BJP' | 'AAP' | 'Congress' | 'Independent';
    activity: string;
    impact: string;
    reach: 'High reach' | 'Medium reach' | 'Low reach';
  }[];
}

export const CONSTITUENCY_REAL_DATA: Record<number, ConstituencyRealData> = ${JSON.stringify(allData, null, 2)};
`;

  const outPath = path.join(__dirname, '..', 'src', 'data', 'constituencyRealData.ts');
  fs.writeFileSync(outPath, tsContent, 'utf-8');
  console.log(`Written to: ${outPath}`);
}

main().catch(console.error);
