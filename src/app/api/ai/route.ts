import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/session';
import { AiAction, generateAiSuggestion } from '@/lib/aiHelper';
import { getClientIP, checkRateLimit, rateLimitExceededResponse } from '@/lib/rateLimit';

const ALLOWED_ACTIONS = new Set<AiAction>(['title', 'content', 'improve']);
const MAX_AI_INPUT_LENGTH = 5000;

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a folosi asistentul AI.' },
        { status: 401 }
      );
    }

    const ip = getClientIP(request);
    const rl = checkRateLimit('ai', `${user.id}:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.remainingMs ?? 15 * 60 * 1000, 15);
    }

    const body = await request.json();
    const content = body?.content;
    const type = body?.type;

    if (typeof type !== 'string' || !ALLOWED_ACTIONS.has(type as AiAction)) {
      return NextResponse.json({ error: 'Tip de acțiune AI invalid.' }, { status: 400 });
    }

    if (typeof content !== 'string' || content.trim().length < 5) {
      return NextResponse.json(
        { error: 'Am nevoie de mai mult context (minim 5 caractere) pentru a genera o sugestie bună!' },
        { status: 400 }
      );
    }

    if (content.length > MAX_AI_INPUT_LENGTH) {
      return NextResponse.json(
        { error: `Textul trimis nu poate depăși ${MAX_AI_INPUT_LENGTH} de caractere.` },
        { status: 400 }
      );
    }

    const result = await generateAiSuggestion(type as AiAction, content);

    return NextResponse.json({
      success: true,
      suggestion: result.suggestion,
      provider: result.provider,
    });
  } catch (error) {
    console.error('[POST /api/ai]', error);
    return NextResponse.json({ error: 'Eroare la procesarea cererii AI.' }, { status: 500 });
  }
}
