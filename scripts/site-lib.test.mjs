import { test } from 'node:test';
import assert from 'node:assert/strict';
import { platformPackage } from './site-lib.mjs';

const candidates = [
  { name: '@almadar/orb-darwin-arm64', os: ['darwin'], cpu: ['arm64'] },
  { name: '@almadar/orb-linux-x64', os: ['linux'], cpu: ['x64'] },
  { name: '@almadar/orb-linux-arm64', os: ['linux'], cpu: ['arm64'] },
];

test('the orb binary package is the one whose declared os and cpu match', () => {
  assert.equal(platformPackage(candidates, 'linux', 'x64'), '@almadar/orb-linux-x64');
  assert.equal(platformPackage(candidates, 'darwin', 'arm64'), '@almadar/orb-darwin-arm64');
});

test('CONTROL a matching os with another cpu is not picked', () => {
  assert.equal(platformPackage(candidates, 'linux', 'arm64'), '@almadar/orb-linux-arm64');
  assert.notEqual(platformPackage(candidates, 'linux', 'arm64'), '@almadar/orb-linux-x64');
});

test('a platform no package declares is refused', () => {
  assert.throws(() => platformPackage(candidates, 'win32', 'x64'), /no orb binary package declares win32-x64/);
});

test('two packages declaring the same platform are refused', () => {
  const twice = [...candidates, { name: '@almadar/orb-linux-x64-musl', os: ['linux'], cpu: ['x64'] }];
  assert.throws(() => platformPackage(twice, 'linux', 'x64'), /2 orb binary packages declare linux-x64/);
});
