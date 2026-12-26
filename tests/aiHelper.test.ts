import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateLocalAiSuggestion, generateAiSuggestion } from '../src/lib/aiHelper.ts';

describe('AI helper & fallback local', () => {
  it('generează titlu relevant fără prefix artificial', () => {
    const title = generateLocalAiSuggestion('title', 'Cum funcționează Server Components în Next.js');
    assert.ok(title.includes('Next.js'));
    assert.ok(title.length > 10);
  });

  it('îmbunătățește punctuația și majusculele în modul improve', () => {
    const polished = generateLocalAiSuggestion('improve', 'next.js este rapid ,iar typescript ajuta mult');
    assert.equal(polished, 'Next.js este rapid, iar typescript ajuta mult.');
  });

  it('folosește fallback local automat când lipsește GEMINI_API_KEY', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const result = await generateAiSuggestion('content', 'Învățăm Prisma și TypeScript');
      assert.equal(result.provider, 'local-fallback');
      assert.ok(result.suggestion.includes('Prisma') || result.suggestion.includes('TypeScript'));
      assert.equal(result.suggestion.includes('[✨ Adăugat de AI]'), false);
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
