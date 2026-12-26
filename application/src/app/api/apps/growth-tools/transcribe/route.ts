import { experimental_transcribe as transcribe } from 'ai';
import { openai } from '@ai-sdk/openai';
import { checkTokenLimit, recordTokenUsage } from '@/lib/rate-limit';

// Token-equivalent for audio transcription
// OpenAI Whisper: $0.006/min, GPT-4o-mini: ~$0.00015/1K tokens
// 1 minute ≈ 40K token-equivalents in cost
const TOKENS_PER_MINUTE_AUDIO = 40_000;

const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: Request) {
  const limit = await checkTokenLimit();
  if (!limit.success) {
    return Response.json(
      { error: `Token limit exceeded (${limit.limit}). Please try again later.` },
      { status: 429 }
    );
  }

  const formData = await req.formData();
  const audioFile = formData.get('audio') as File | null;

  if (!audioFile || typeof audioFile.arrayBuffer !== 'function') {
    return Response.json({ error: 'No audio file provided' }, { status: 400 });
  }

  if (audioFile.size > MAX_AUDIO_BYTES) {
    return Response.json({ error: 'Audio file exceeds 15 MB limit' }, { status: 413 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: 'OpenAI API key not configured' }, { status: 500 });
  }

  const arrayBuffer = await audioFile.arrayBuffer();

  const result = await transcribe({
    model: openai.transcription('gpt-4o-mini-transcribe'),
    audio: new Uint8Array(arrayBuffer),
  });

  // Record usage before returning so serverless execution does not drop the write
  if (result.durationInSeconds) {
    const tokenEquivalent = Math.ceil((result.durationInSeconds / 60) * TOKENS_PER_MINUTE_AUDIO);
    await recordTokenUsage(tokenEquivalent).catch((err) => console.error('[Transcribe] Failed to record token usage:', err));
  }

  return Response.json({ text: result.text });
}
