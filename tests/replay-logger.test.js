'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const { join } = require('node:path');
const { createLogger } = require('../ReplayLogger.js');

function fixture(t) {
  const tmp = fs.mkdtempSync(join(os.tmpdir(), 'replay-check-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const src = join(tmp, 'in'), dst = join(tmp, 'out');
  fs.mkdirSync(src);
  fs.mkdirSync(dst);
  const file = join(src, '_!lastracereplay!_.rpl');
  return { src, dst, file, poll: createLogger(src, dst) };
}

test('absent, empty and changing replay are ignored', t => {
  const { poll, file, dst } = fixture(t);
  assert.equal(poll(), 'waiting');
  fs.writeFileSync(file, '');
  assert.equal(poll(), 'waiting');
  fs.writeFileSync(file, 'a');
  assert.equal(poll(), 'settling');
  fs.writeFileSync(file, 'b');
  assert.equal(poll(), 'settling');
  fs.unlinkSync(file);
  assert.equal(poll(), 'waiting');
  assert.deepEqual(fs.readdirSync(dst), []);
});

test('preserves exact bytes, unrelated files and both events across restarts', t => {
  const { poll, file, dst, src } = fixture(t);
  const extra = join(dst, 'log.txt');
  fs.writeFileSync(extra, 'keep');
  const bytes = Buffer.from([255, 0, ...Buffer.from('gamevar=Race\n')]);
  fs.writeFileSync(file, bytes);
  poll();
  assert.equal(poll(), 'saved');
  assert.deepEqual(fs.readFileSync(file), bytes);
  const first = join(dst, fs.readdirSync(dst).find(s => s !== 'log.txt'));
  assert.match(fs.readFileSync(join(first, 'event.log'), 'utf8'), /hint: Race/);
  const next = createLogger(src, dst);
  next();
  assert.equal(next(), 'unchanged');
  fs.writeFileSync(file, 'gamevar=../../escape');
  next();
  assert.equal(next(), 'saved');
  assert.equal(fs.readdirSync(dst).length, 3);
  assert.equal(fs.readFileSync(extra, 'utf8'), 'keep');
  assert.deepEqual(fs.readFileSync(join(first, 'replay.rpl')), bytes);
  const second = fs.readdirSync(dst).find(s => s !== 'log.txt' && join(dst, s) !== first);
  assert.match(fs.readFileSync(join(dst, second, 'event.log'), 'utf8'), /hint: unknown/);
});

test('never overwrites a conflicting or incomplete archive', t => {
  const { poll, file, dst } = fixture(t);
  fs.writeFileSync(file, 'x');
  poll();
  poll();
  const folder = join(dst, fs.readdirSync(dst)[0]);
  fs.writeFileSync(join(folder, 'event.log'), 'keep');
  assert.throws(poll);
  assert.equal(fs.readFileSync(join(folder, 'event.log'), 'utf8'), 'keep');
  fs.unlinkSync(join(folder, 'replay.rpl'));
  assert.throws(poll);
  assert.equal(fs.readFileSync(file, 'utf8'), 'x');
});

test('rejects output in the source tree', t => {
  const { src } = fixture(t);
  assert.throws(() => createLogger(src, src));
  fs.mkdirSync(join(src, 'nested'));
  assert.throws(() => createLogger(src, join(src, 'nested')));
});
