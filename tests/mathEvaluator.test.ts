import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMathExpression } from '../src/components/calculator/mathEvaluator.ts';

describe('evaluateMathExpression', () => {
  it('respectă precedența operatorilor și parantezele', () => {
    assert.equal(evaluateMathExpression('2 + 3 * 4'), '14');
    assert.equal(evaluateMathExpression('(2 + 3) * 4'), '20');
    assert.equal(evaluateMathExpression('10 ÷ 2 + 3 × 5'), '20');
  });

  it('suportă puteri și operatori unari', () => {
    assert.equal(evaluateMathExpression('2^3'), '8');
    assert.equal(evaluateMathExpression('-2^2'), '-4');
    assert.equal(evaluateMathExpression('(-2)^2'), '4');
    assert.equal(evaluateMathExpression('2^-2'), '0.25');
  });

  it('tratează sigur împărțirea la zero și expresiile invalide', () => {
    assert.equal(evaluateMathExpression(''), '');
    assert.equal(evaluateMathExpression('10 / 0'), 'Eroare');
    assert.equal(evaluateMathExpression('process.exit(1)'), 'Expresie invalidă');
    assert.equal(evaluateMathExpression('2 + (3 * 4'), 'Eroare');
  });
});
