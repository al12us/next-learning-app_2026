type Token =
  | { type: 'number'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' | '**' }
  | { type: 'paren'; value: '(' | ')' };

function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          dotCount++;
          if (dotCount > 1) return null;
        }
        numStr += input[i];
        i++;
      }
      if (numStr === '.') return null;
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: 'number', value });
      continue;
    }

    if (ch === '*' && input[i + 1] === '*') {
      tokens.push({ type: 'op', value: '**' });
      i += 2;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }

    return null;
  }

  return tokens;
}

function parseTokens(tokens: Token[]): number {
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parsePrimary(): number {
    const token = peek();
    if (!token) throw new Error('Unexpected end of expression');

    if (token.type === 'number') {
      consume();
      return token.value;
    }

    if (token.type === 'paren' && token.value === '(') {
      consume();
      const val = parseAdditive();
      const closing = peek();
      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }

    throw new Error('Unexpected token');
  }

  function parsePower(): number {
    const base = parsePrimary();
    const next = peek();
    if (next && next.type === 'op' && next.value === '**') {
      consume();
      const exponent = parseUnary();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    const token = peek();
    if (token && token.type === 'op' && (token.value === '+' || token.value === '-')) {
      consume();
      return token.value === '-' ? -parseUnary() : parseUnary();
    }
    return parsePower();
  }

  function parseMultiplicative(): number {
    let left = parseUnary();
    while (true) {
      const next = peek();
      if (next && next.type === 'op' && (next.value === '*' || next.value === '/' || next.value === '%')) {
        consume();
        const right = parseUnary();
        if (next.value === '*') left *= right;
        else if (next.value === '/') left /= right;
        else left %= right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseAdditive(): number {
    let left = parseMultiplicative();
    while (true) {
      const next = peek();
      if (next && next.type === 'op' && (next.value === '+' || next.value === '-')) {
        consume();
        const right = parseMultiplicative();
        left = next.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  const result = parseAdditive();
  if (pos !== tokens.length) {
    throw new Error('Trailing tokens');
  }
  return result;
}

/** Evaluează sigur expresii aritmetice fără eval/Function. */
export function evaluateMathExpression(expr: string): string {
  if (!expr.trim()) return '';

  const sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**');

  if (/[^0-9+\-*/().%\s]/.test(sanitized)) {
    return 'Expresie invalidă';
  }

  const tokens = tokenize(sanitized);
  if (!tokens) {
    return 'Expresie invalidă';
  }
  if (tokens.length === 0) {
    return '';
  }

  try {
    const calcResult = parseTokens(tokens);
    if (typeof calcResult === 'number' && !Number.isNaN(calcResult) && Number.isFinite(calcResult)) {
      return Number.isInteger(calcResult)
        ? calcResult.toString()
        : Number(calcResult.toFixed(6)).toString();
    }
    return 'Eroare';
  } catch {
    return 'Eroare';
  }
}
