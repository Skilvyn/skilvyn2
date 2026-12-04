import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  buildSignupMetadata,
  generateOtpCode,
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
  normalizeOtpInput,
} from './authEmailHelpers.ts';

Deno.test('email validation + normalisation', () => {
  assertEquals(normalizeEmail('  Foo@Bar.COM '), 'foo@bar.com');
  assert(isValidEmail('a@b.co'));
  assert(!isValidEmail('no-at-sign'));
  assert(!isValidEmail('a b@c.com'));
});

Deno.test('password policy', () => {
  assert(isStrongPassword('Abcdef12'));
  assert(!isStrongPassword('abcdef12'));
  assert(!isStrongPassword('Abcdefgh'));
  assert(!isStrongPassword('Ab1'));
  assert(!isStrongPassword(123456789));
});

Deno.test('otp code is 6 digits', () => {
  for (let i = 0; i < 50; i++) assert(/^\d{6}$/.test(generateOtpCode()));
  assertEquals(normalizeOtpInput(' 12 34-56 '), '123456');
});

Deno.test('signup metadata rejects privileged roles', () => {
  const r = buildSignupMetadata({ full_name: 'Test User', role: 'super_admin' });
  assert(r.ok === false);
  const admin = buildSignupMetadata({ full_name: 'Test User', role: 'admin' });
  assert(admin.ok === false);
});

Deno.test('signup metadata accepts valid student payload', () => {
  const r = buildSignupMetadata({
    full_name: 'Test User',
    role: 'online_student',
    phone: '9876543210',
    terms_version: 'v1',
    student: {
      occupation_type: 'college_student',
      institute_name: 'ABC College',
      guardian_relation: 'father',
      guardian_name: 'Parent',
      guardian_phone: '9876543210',
    },
  });
  assert(r.ok === true);
  if (r.ok) {
    assertEquals(r.metadata.role, 'online_student');
    assertEquals(r.metadata.guardian_phone, '9876543210');
    assert(Boolean(r.metadata.terms_accepted_at));
  }
});

Deno.test('signup metadata rejects bad guardian phone / occupation', () => {
  assert(
    buildSignupMetadata({
      full_name: 'Test User',
      role: 'online_student',
      student: { guardian_phone: '12345' },
    }).ok === false
  );
  assert(
    buildSignupMetadata({
      full_name: 'Test User',
      role: 'online_student',
      student: { occupation_type: 'hacker' },
    }).ok === false
  );
});
