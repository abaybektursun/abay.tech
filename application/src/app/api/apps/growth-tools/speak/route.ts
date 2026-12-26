import { experimental_generateSpeech as generateSpeech } from 'ai';
import { elevenlabs } from '@ai-sdk/elevenlabs';
import { checkTokenLimit, recordTokenUsage } from '@/lib/rate-limit';

// Token-equivalent for TTS
// ElevenLabs: ~$0.18/1K chars (Creator tier), normalize to token-equivalent
// 1K characters ≈ 100K token-equivalents in cost
const TOKENS_PER_1K_CHARS = 100_000;

// Default voice ID (Rachel - calm, professional)
const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM';

const MAX_TTS_CHARS = 4000;

export async function POST(req: Request) {
  const limit = await checkTokenLimit();
  if (!limit.success) {
    return Response.json(
      { error: `Token limit exceeded (${limit.limit}). Please try again later.` },
      { status: 429 }
    );
  }

  const { text, voice, voiceSettings } = await req.json();

  if (typeof text !== 'string' || !text.trim()) {
    return Response.json({ error: 'No text provided' }, { status: 400 });
  }

  if (text.length > MAX_TTS_CHARS) {
    return Response.json({ error: `Text exceeds maximum length of ${MAX_TTS_CHARS} characters` }, { status: 400 });
  }

  if (!process.env.ELEVENLABS_API_KEY) {
    return Response.json({ error: 'ElevenLabs API key not configured' }, { status: 500 });
  }

  const { audio } = await generateSpeech({
    model: elevenlabs.speech('eleven_flash_v2_5'),
    text,
    voice: typeof voice === 'string' && voice.trim() ? voice : DEFAULT_VOICE_ID,
    providerOptions: voiceSettings ? {
      elevenlabs: {
        voiceSettings: {
          stability: voiceSettings.stability,
          similarityBoost: voiceSettings.similarity_boost,
          style: voiceSettings.style,
        },
      },
    } : undefined,
  });

  // Record usage before returning so serverless execution does not drop the write
  const tokenEquivalent = Math.ceil((text.length / 1000) * TOKENS_PER_1K_CHARS);
  await recordTokenUsage(tokenEquivalent).catch((err) => console.error('[Speak] Failed to record token usage:', err));

  const binaryData = Buffer.from(audio.base64, 'base64');

  return new Response(binaryData, {
    headers: {
      'Content-Type': `audio/${audio.format || 'mpeg'}`,
    },
  });
}
