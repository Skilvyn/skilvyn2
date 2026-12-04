import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  sanitizeInternalPath,
  isSafeExternalUrl,
  validateAvatarFile,
} from '../../../src/lib/security.ts';

Deno.test('sanitizeInternalPath blocks open redirects and dangerous schemes', () => {
  assertEquals(sanitizeInternalPath('/student/dashboard'), '/student/dashboard');
  assertEquals(sanitizeInternalPath('/student/dashboard?tab=cohort#top'), '/student/dashboard?tab=cohort#top');
  assertEquals(sanitizeInternalPath('https://evil.example/phish'), '/student/dashboard');
  assertEquals(sanitizeInternalPath('//evil.example/phish'), '/student/dashboard');
  assertEquals(sanitizeInternalPath('/\\evil.example/phish'), '/student/dashboard');
  assertEquals(sanitizeInternalPath('javascript:alert(1)'), '/student/dashboard');
  assertEquals(sanitizeInternalPath(''), '/student/dashboard');
  assertEquals(sanitizeInternalPath(null, '/fallback'), '/fallback');
});

Deno.test('isSafeExternalUrl permits only https URLs', () => {
  assertEquals(isSafeExternalUrl('https://meet.google.com/abc-defg-hij'), true);
  assertEquals(isSafeExternalUrl('http://insecure.example.com'), false);
  assertEquals(isSafeExternalUrl('javascript:alert(document.cookie)'), false);
  assertEquals(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
  assertEquals(isSafeExternalUrl('file:///etc/passwd'), false);
  assertEquals(isSafeExternalUrl(''), false);
});

Deno.test('validateAvatarFile accepts genuine PNG/JPEG/WebP and rejects spoofed or oversized files', async () => {
  // Valid PNG signature
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const validPng = new File([pngBytes], 'avatar.png', { type: 'image/png' });
  const pngRes = await validateAvatarFile(validPng);
  assertEquals(pngRes.safeExt, 'png');
  assertEquals(pngRes.mime, 'image/png');

  // Valid JPEG signature
  const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const validJpg = new File([jpgBytes], 'photo.jpg', { type: 'image/jpeg' });
  const jpgRes = await validateAvatarFile(validJpg);
  assertEquals(jpgRes.safeExt, 'jpg');

  // Spoofed JPEG containing HTML/XSS payload
  const spoofBytes = new TextEncoder().encode('<html><script>alert(1)</script></html>');
  const spoofed = new File([spoofBytes], 'evil.jpg', { type: 'image/jpeg' });
  await assertRejects(() => validateAvatarFile(spoofed));

  // SVG upload blocked
  const svgBytes = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
  const svgFile = new File([svgBytes], 'icon.svg', { type: 'image/svg+xml' });
  await assertRejects(() => validateAvatarFile(svgFile));

  // Oversized file (> 2 MB) blocked
  const bigBytes = new Uint8Array(2 * 1024 * 1024 + 10);
  bigBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const bigFile = new File([bigBytes], 'huge.png', { type: 'image/png' });
  await assertRejects(() => validateAvatarFile(bigFile));
});
