import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signToken, verifyToken } from '../src/lib/auth.ts';

describe('JWT auth helpers', () => {
  it('semnează și verifică un token JWT valid', async () => {
    const token = await signToken({
      sub: '42',
      email: 'test@nextapp.ro',
      role: 'USER',
      name: 'Alex Test',
    });

    const verified = await verifyToken(token);
    assert.ok(verified);
    assert.equal(verified.sub, '42');
    assert.equal(verified.email, 'test@nextapp.ro');
    assert.equal(verified.role, 'USER');
    assert.equal(verified.name, 'Alex Test');
  });

  it('respinge token-urile alterate sau goale', async () => {
    assert.equal(await verifyToken(''), null);
    assert.equal(await verifyToken('invalid.jwt.token'), null);
  });
});
