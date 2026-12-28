'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const filename = '_!lastracereplay!_.rpl';

function regular(file) {
  const stat = fs.lstatSync(file, { bigint: true });
  if (!stat.isFile()) throw new Error('Expected a regular file');
  return stat;
}

function readSnapshot(file) {
  const before = regular(file);
  if (!before.size) return null;
  const bytes = fs.readFileSync(file);
  const after = regular(file);
  if (BigInt(bytes.length) !== after.size ||
      ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs'].some(k => before[k] !== after[k])) return null;
  const key = createHash('sha256').update(bytes).digest('hex');
  return { bytes, key, time: after.mtimeNs.toString() };
}

function createLogger(input, archive) {
  const source = fs.realpathSync(input);
  const destination = fs.realpathSync(archive);
  for (const dir of [source, destination]) {
    if (!fs.statSync(dir).isDirectory()) throw new Error('Choose existing directories');
  }
  const rel = path.relative(source, destination);
  if (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep))
    throw new Error('Keep the archive outside the replay directory');

  let previous;
  return function poll() {
    let snapshot;
    try {
      snapshot = readSnapshot(path.join(source, filename));
    } catch (error) {
      previous = undefined;
      if (error.code === 'ENOENT') return 'waiting';
      throw error;
    }
    if (!snapshot) {
      previous = undefined;
      return 'waiting';
    }
    const { bytes, key, time } = snapshot;
    const id = time + '-' + key;
    if (previous !== id) {
      previous = id;
      return 'settling';
    }

    // Only the digest enters the path. Treat the replay as binary, never as commands.
    const folder = path.join(destination, key);
    const copy = path.join(folder, 'replay.rpl');
    const log = path.join(folder, 'event.log');
    const mode = /gamevar=([A-Za-z0-9_-]{1,48})(?=[\s\x00]|$)/.exec(bytes.toString('latin1'))?.[1];
    const details = Buffer.from('SHA256: ' + key + '\nBytes: ' + bytes.length +
      '\nGame mode hint: ' + (mode || 'unknown') + '\n');

    try {
      fs.mkdirSync(folder);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (!fs.lstatSync(folder).isDirectory()) throw new Error('Archive path conflict');
      regular(copy);
      regular(log);
      if (!fs.readFileSync(copy).equals(bytes) || !fs.readFileSync(log).equals(details))
        throw new Error('Existing archive differs. Inspect it before retrying.');
      return 'unchanged';
    }
    fs.writeFileSync(copy, bytes, { flag: 'wx' });
    if (!fs.readFileSync(copy).equals(bytes)) throw new Error('Replay copy mismatch');
    fs.writeFileSync(log, details, { flag: 'wx' });
    return 'saved';
  };
}

module.exports = { createLogger };

if (require.main === module) {
  if (process.argv.length !== 4) {
    console.error('Usage: node ReplayLogger.js <replay-directory> <separate-archive-directory>');
    process.exitCode = 2;
  } else {
    try {
      const poll = createLogger(process.argv[2], process.argv[3]);
      function tick() {
        try {
          if (poll() === 'saved') console.log('Saved a replay and event log.');
        } catch (error) {
          console.error('Archive stopped. Check input, permissions and incomplete archives.', error.code || '');
          process.exitCode = 1;
          return;
        }
        setTimeout(tick, 10000);
      }
      tick();
    } catch {
      console.error('Check the input and separate archive directories.');
      process.exitCode = 2;
    }
  }
}
