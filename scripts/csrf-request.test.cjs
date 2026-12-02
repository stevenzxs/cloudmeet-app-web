const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');

test('auth mutations rely on the shared request interceptor for CSRF', () => {
  const authApi = read('src/api/authApi.ts');

  assert.doesNotMatch(authApi, /csrfHeaders|\/auth\/csrf/);
  assert.match(authApi, /login\(input: LoginInput\): Promise<UserProfile>\s*\{\s*return post<UserProfile, LoginInput>\('\/auth\/login', input\)/);
  assert.match(authApi, /register\(input: RegistrationInput\): Promise<UserProfile>\s*\{\s*return post<UserProfile, RegistrationInput>\('\/auth\/register', input\)/);
  assert.match(authApi, /async logout\(\): Promise<void>\s*\{\s*await post<void>\('\/auth\/logout', undefined\)/);
});

test('admin mutations do not prefetch CSRF before the interceptor', () => {
  const adminUsersApi = read('src/api/adminUsersApi.ts');
  assert.doesNotMatch(adminUsersApi, /postCsrfHeaders|\/auth\/csrf/);
  assert.doesNotMatch(adminUsersApi, /mutationConfig\(headers\)/);
});

test('shared interceptor fetches CSRF once and honors an explicitly supplied token', () => {
  const request = read('src/api/request.ts');
  assert.match(request, /if \(!headers\.has\('X-XSRF-TOKEN'\)\) \{\s*const token = await getCsrfToken\(\)\s*\n\s*headers\.set\('X-XSRF-TOKEN', token\)/);
  assert.match(request, /const token = await getCsrfToken\(\)\s*\n\s*headers\.set\('X-XSRF-TOKEN', token\)/);
});
