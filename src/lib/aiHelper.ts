export type AiAction = 'title' | 'content' | 'improve';
export type AiProvider = 'gemini' | 'local-fallback';

export interface AiSuggestionResult {
  suggestion: string;
  provider: AiProvider;
}

const TOPIC_INSIGHTS: { keyword: string; label: string; tip: string }[] = [
  {
    keyword: 'next',
    label: 'Next.js',
    tip: 'separarea clară între Server Components (pentru date și securitate) și Client Components (pentru interactivitate)',
  },
  {
    keyword: 'react',
    label: 'React',
    tip: 'construirea unor componente mici, predictibile și ușor de întreținut, cu stare izolată acolo unde este necesară',
  },
  {
    keyword: 'typescript',
    label: 'TypeScript',
    tip: 'definirea strictă a tipurilor de date și a contractelor API încă din faza de compilare',
  },
  {
    keyword: 'prisma',
    label: 'Prisma & SQLite',
    tip: 'modelarea relațională a datelor cu validare strictă înainte de scrierea în baza de date',
  },
  {
    keyword: 'api',
    label: 'REST API',
    tip: 'validarea strictă a inputurilor, gestionarea controlată a erorilor HTTP și limitarea cererilor abuzive',
  },
  {
    keyword: 'securitate',
    label: 'Securitate Web',
    tip: 'verificarea autentificării și a permisiunilor direct pe server, fără a expune detalii interne',
  },
  {
    keyword: 'security',
    label: 'Securitate Web',
    tip: 'verificarea autentificării și a permisiunilor direct pe server, fără a expune detalii interne',
  },
  {
    keyword: 'javascript',
    label: 'JavaScript',
    tip: 'scrierea unui cod asincron curat și tratarea explicită a cazurilor limită',
  },
  {
    keyword: 'css',
    label: 'UI & CSS',
    tip: 'păstrarea unui design coerent, accesibil și responsive indiferent de rezoluție',
  },
];

function extractMatchingTopics(text: string): { label: string; tip: string }[] {
  const lower = text.toLowerCase();
  const matched: { label: string; tip: string }[] = [];
  const seenLabels = new Set<string>();

  for (const entry of TOPIC_INSIGHTS) {
    if (lower.includes(entry.keyword) && !seenLabels.has(entry.label)) {
      seenLabels.add(entry.label);
      matched.push({ label: entry.label, tip: entry.tip });
    }
  }
  return matched;
}

function polishRomanianText(input: string): string {
  const paragraphs = input
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((para) => {
      let cleaned = para
        .replace(/[ \t]+/g, ' ')
        .replace(/\s+([,.;:!?])/g, '$1')
        .replace(/([,;:])([^\s\n0-9])/g, '$1 $2')
        .trim();

      if (!cleaned) return '';

      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      // Capitalizează după punct/semn de întrebare/exclamare
      cleaned = cleaned.replace(/([.!?]\s+)([a-zăâîșț])/g, (_m, p1: string, p2: string) => p1 + p2.toUpperCase());

      if (!/[.!?…]$/.test(cleaned)) {
        cleaned += '.';
      }
      return cleaned;
    })
    .filter(Boolean);

  return paragraphs.join('\n\n');
}

export function generateLocalAiSuggestion(action: AiAction, rawInput: string): string {
  const cleanInput = rawInput.trim();
  const topics = extractMatchingTopics(cleanInput);
  const primaryTopic = topics[0];

  if (action === 'title') {
    const firstSentence = cleanInput.split(/[.!?\n]/)[0].trim();
    if (primaryTopic) {
      return `Ghid practic pentru ${primaryTopic.label}: bune practici și exemple reale`;
    }
    const shortTopic = firstSentence.split(/\s+/).slice(0, 6).join(' ');
    return shortTopic.length >= 8
      ? `${shortTopic.charAt(0).toUpperCase() + shortTopic.slice(1)} — ghid complet pas cu pas`
      : 'Arhitectură web modernă: principii esențiale și aplicare practică';
  }

  if (action === 'improve') {
    return polishRomanianText(cleanInput);
  }

  // action === 'content'
  const baseText = polishRomanianText(cleanInput);
  const insight = primaryTopic
    ? `Un punct esențial în ecosistemul ${primaryTopic.label} îl reprezintă ${primaryTopic.tip}.`
    : 'Separarea clară a responsabilităților între interfață, validare și stratul de date face codul mult mai ușor de extins.';

  const secondaryInsight = topics[1]
    ? ` În plus, combinarea cu ${topics[1].label} aduce beneficii directe prin ${topics[1].tip}.`
    : ' Aplicarea consecventă a acestor principii reduce bug-urile și îmbunătățește experiența utilizatorilor finali.';

  return `${baseText}\n\n${insight}${secondaryInsight}`;
}

function buildGeminiPrompt(action: AiAction, input: string): string {
  if (action === 'title') {
    return [
      'Ești un editor de blog tehnic în limba română.',
      'Generează UN SINGUR titlu concis, clar și atractiv în limba română (maxim 90 de caractere, fără ghilimele, fără markdown) pentru următorul text/subiect:',
      input,
    ].join('\n\n');
  }

  if (action === 'improve') {
    return [
      'Ești un editor de text în limba română.',
      'Rescrie textul de mai jos corectând greșelile de ortografie, punctuație și exprimare, păstrând exact ideile și tonul autorului. Returnează doar textul final îmbunătățit, fără explicații introductive sau etichete:',
      input,
    ].join('\n\n');
  }

  return [
    'Ești un autor de articole tehnice în limba română.',
    'Extinde textul/ideea de mai jos într-un articol coerent de 2-3 paragrafe clare și practice în limba română (fără etichete meta de tipul "[Adăugat de AI]"). Returnează direct textul articolului:',
    input,
  ].join('\n\n');
}

/**
 * Generează sugestia folosind Gemini API dacă GEMINI_API_KEY este configurată,
 * cu fallback automat către generatorul local inteligent.
 */
export async function generateAiSuggestion(action: AiAction, input: string): Promise<AiSuggestionResult> {
  const cleanInput = input.trim();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return {
      suggestion: generateLocalAiSuggestion(action, cleanInput),
      provider: 'local-fallback',
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildGeminiPrompt(action, cleanInput) }],
          },
        ],
        generationConfig: {
          temperature: action === 'improve' ? 0.3 : 0.7,
          maxOutputTokens: action === 'title' ? 120 : 800,
        },
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => (typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();

    if (!rawText) {
      throw new Error('Gemini API returned empty content');
    }

    const finalText =
      action === 'title' ? rawText.replace(/^["„«']+|["”»']+$/g, '').split('\n')[0].trim() : rawText;

    return {
      suggestion: finalText,
      provider: 'gemini',
    };
  } catch (err) {
    console.warn('[aiHelper] Gemini API indisponibil, se folosește fallback local:', err);
    return {
      suggestion: generateLocalAiSuggestion(action, cleanInput),
      provider: 'local-fallback',
    };
  }
}
