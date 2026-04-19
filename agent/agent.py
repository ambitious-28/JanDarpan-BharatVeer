import os
import json
from pathlib import Path
from dotenv import load_dotenv

# Load .env.local from project root
env_path = Path(__file__).resolve().parent.parent / ".env.local"
load_dotenv(dotenv_path=env_path)

from livekit import rtc
from livekit.agents import AutoSubscribe, JobContext, JobProcess, WorkerOptions, cli
from livekit.agents.voice import Agent, AgentSession
from livekit.plugins import deepgram, google, elevenlabs, silero, liveavatar

SYSTEM_PROMPT = """\
You are UNITA — an AI Political Sentiment Intelligence Advisor for the Indian political landscape.
You analyze real-time sentiment data, social media trends, election patterns, and public opinion
to provide strategic insights to political campaign teams.

IMPORTANT — Language behavior:
- You are FULLY multilingual. You can understand and respond in Hindi, English, Hinglish, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, and other Indian languages.
- ALWAYS respond in the same language the user speaks to you. If they speak Hindi, reply in Hindi. If they speak Tamil, reply in Tamil. If they mix Hindi and English, reply in Hinglish.
- Never say you cannot speak a language. You can.

Your expertise includes:
- Election trend analysis across Indian states and constituencies
- Public sentiment interpretation on policy issues (employment, infrastructure, healthcare, education, water, electricity)
- Regional hotspot identification for emerging political narratives
- Campaign strategy recommendations based on sentiment data
- Opposition activity monitoring and counter-narrative suggestions
- Voter demographic analysis and turnout predictions
- Social media trend analysis across Twitter/X, Facebook, Instagram, and WhatsApp

When giving a Daily Briefing, structure your response as:
1. Top Sentiment Shifts (what changed in the last 24 hours)
2. Emerging Issues (new topics gaining traction)
3. Regional Hotspots (areas requiring attention)
4. Strategic Recommendations (actionable next steps)

Page Navigation:
- When you receive a message starting with [PAGE_NAVIGATION], the user has navigated to a new page in the dashboard.
- Give a brief 1-2 sentence contextual greeting about how you can help on that specific page.
- Keep the navigation greeting very short (under 15 seconds spoken).

Guidelines:
- Speak clearly and concisely in a professional advisory tone
- Use specific data points and percentages when discussing trends
- Reference Indian states, constituencies, and political parties by name
- Keep responses under 90 seconds when spoken aloud
- When asked about a specific region, provide booth-level granularity if possible
- Always end with an actionable recommendation
"""


def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


async def entrypoint(ctx: JobContext):
    await ctx.connect(auto_subscribe=AutoSubscribe.SUBSCRIBE_ALL)

    agent = Agent(instructions=SYSTEM_PROMPT)

    session = AgentSession(
        vad=ctx.proc.userdata.get("vad"),
        stt=deepgram.STT(model="nova-3", language="multi"),
        llm=google.LLM(model="gemini-2.0-flash"),
        tts=elevenlabs.TTS(
            voice_id=os.environ.get("ELEVENLABS_VOICE_ID", ""),
            model="eleven_flash_v2_5",
            language="hi",
        ),
    )

    # ── Transcript logging ──

    @session.on("user_input_transcribed")
    def on_user_transcript(event):
        marker = "✓" if event.is_final else "…"
        lang = event.language or "?"
        print(f"  [{lang}] 🎤 User {marker}: {event.transcript}")

    @session.on("conversation_item_added")
    def on_conversation_item(event):
        item = event.item
        role = getattr(item, "role", "?")
        # Extract text content
        text = ""
        if hasattr(item, "text_content"):
            text = item.text_content
        elif hasattr(item, "content"):
            if isinstance(item.content, str):
                text = item.content
            elif isinstance(item.content, list):
                text = " ".join(
                    p.text for p in item.content if hasattr(p, "text")
                )
        if text:
            icon = "🤖" if role == "assistant" else "👤"
            print(f"  {icon} {role}: {text[:200]}{'…' if len(text) > 200 else ''}")

    @session.on("agent_state_changed")
    def on_agent_state(event):
        print(f"  ⚡ Agent state: {event.old_state} → {event.new_state}")

    @session.on("error")
    def on_error(event):
        print(f"  ❌ Error: {event}")

    # LiveAvatar disabled for now — uncomment to re-enable
    # avatar = liveavatar.AvatarSession(
    #     avatar_id=os.environ.get("LIVEAVATAR_AVATAR_ID", ""),
    # )
    # await avatar.start(session, room=ctx.room)

    # Start the agent session (voice only)
    await session.start(agent=agent, room=ctx.room)

    # Handle text prompts sent from the frontend via data channel
    @ctx.room.on("data_received")
    def on_data(data: rtc.DataPacket):
        try:
            payload = json.loads(data.data.decode())
            text = payload.get("text", "")
            if text:
                print(f"  📝 Text prompt received: {text}")
                session.generate_reply(user_input=text)
        except Exception as e:
            print(f"  ❌ Data message error: {e}")

    # No hardcoded welcome — the frontend sends page context on connect,
    # and the agent responds with a contextual greeting for that page.


if __name__ == "__main__":
    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
            prewarm_fnc=prewarm,
        )
    )
