// JSON file persistence using fs/promises. One file per collection. Writes are serialized per file.
const fs = require('fs/promises');
const path = require('path');
const { dataDir } = require('../config');

const queues = new Map();

async function read(collection) {
  try {
    return JSON.parse(await fs.readFile(path.join(dataDir, `${collection}.json`), 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

function write(collection, items) {
  const file = path.join(dataDir, `${collection}.json`);
  const prev = queues.get(file) || Promise.resolve();
  const next = prev.then(async () => {
    await fs.mkdir(dataDir, { recursive: true });
    const tmp = `${file}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(items, null, 2));
    await fs.rename(tmp, file); // atomic replace
  });
  queues.set(file, next.catch(() => {}));
  return next;
}

module.exports = { read, write };
