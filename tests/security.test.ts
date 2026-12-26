import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AppError,
  parsePositiveInt,
  isValidAvatarDataUrl,
  getSafeRedirectPath,
  validateSafeCoverImageUrl,
  htmlEscape,
} from '../src/lib/security.ts';

describe('security helpers', () => {
  it('parsePositiveInt acceptă doar întregi strict pozitivi', () => {
    assert.equal(parsePositiveInt(42), 42);
    assert.equal(parsePositiveInt('7'), 7);
    assert.equal(parsePositiveInt(' 15 '), 15);
    assert.equal(parsePositiveInt(0), null);
    assert.equal(parsePositiveInt(-3), null);
    assert.equal(parsePositiveInt('3.14'), null);
    assert.equal(parsePositiveInt('abc'), null);
    assert.equal(parsePositiveInt(''), null);
  });

  it('isValidAvatarDataUrl permite imagini raster și respinge SVG/payload invalid', () => {
    assert.equal(isValidAvatarDataUrl('data:image/png;base64,iVBORw0KGgo='), true);
    assert.equal(isValidAvatarDataUrl('data:image/webp;base64,UklGRg=='), true);
    assert.equal(isValidAvatarDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
    assert.equal(isValidAvatarDataUrl('data:image/png;base64,abc);background:red'), false);
    assert.equal(isValidAvatarDataUrl('https://example.com/a.png'), false);
  });

  it('getSafeRedirectPath previne Open Redirect', () => {
    assert.equal(getSafeRedirectPath('/profile'), '/profile');
    assert.equal(getSafeRedirectPath('/posts/12?q=test'), '/posts/12?q=test');
    assert.equal(getSafeRedirectPath('https://evil.com', '/posts'), '/posts');
    assert.equal(getSafeRedirectPath('//evil.com', '/posts'), '/posts');
    assert.equal(getSafeRedirectPath('/\\evil.com', '/posts'), '/posts');
  });

  it('validateSafeCoverImageUrl acceptă doar HTTPS public sau gol', () => {
    assert.equal(validateSafeCoverImageUrl(''), null);
    assert.equal(validateSafeCoverImageUrl(undefined), null);
    assert.equal(
      validateSafeCoverImageUrl(' https://picsum.photos/seed/1/800/400 '),
      'https://picsum.photos/seed/1/800/400'
    );
    assert.throws(() => validateSafeCoverImageUrl('http://picsum.photos/1.jpg'), AppError);
    assert.throws(() => validateSafeCoverImageUrl('javascript:alert(1)'), AppError);
    assert.throws(() => validateSafeCoverImageUrl('https://localhost/test.png'), AppError);
  });

  it('htmlEscape escapează caracterele speciale', () => {
    assert.equal(htmlEscape(`<script>'a' & "b"</script>`), '&lt;script&gt;&#39;a&#39; &amp; &quot;b&quot;&lt;/script&gt;');
  });
});
