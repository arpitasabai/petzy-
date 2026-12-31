/* PETZY MongoDB Atlas Connection & Store Helper */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_COLLECTION = 'petzy_store';

function readEnvFallback(varName) {
  if (process.env[varName]) return process.env[varName];
  const envFiles = [
    path.resolve(__dirname, '..', '.env.local'),
    path.resolve(__dirname, '..', '.env')
  ];
  for (const filePath of envFiles) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        if (key !== varName) continue;
        let val = line.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (val) return val;
      }
    } catch {
      // ignore env read errors
    }
  }
  return '';
}

export async function getMongoDb() {
  const uri = readEnvFallback('MONGODB_URI');
  if (!uri) return null;

  const dbName = readEnvFallback('MONGODB_DB') || 'petzy';

  if (!globalThis.__petzyMongoPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10
    });
    globalThis.__petzyMongoPromise = client
      .connect()
      .then((connected) => connected.db(dbName))
      .catch((err) => {
        console.error('[PETZY MongoDB] Connection failed:', err.message);
        globalThis.__petzyMongoPromise = null;
        return null;
      });
  }

  return globalThis.__petzyMongoPromise;
}

export async function requireMongoDb() {
  const db = await getMongoDb();
  if (!db) {
    throw new Error('MongoDB database is unavailable. Check MONGODB_URI and network connectivity.');
  }
  return db;
}

export async function loadAllStoreDocs() {
  const db = await requireMongoDb();
  const docs = await db.collection(STORE_COLLECTION).find({}).toArray();
  const map = {};
  for (const doc of docs) {
    if (doc && doc._id) {
      map[String(doc._id)] = doc.data;
    }
  }
  return map;
}

export async function saveStoreDoc(key, data) {
  const db = await requireMongoDb();
  await db.collection(STORE_COLLECTION).updateOne(
    { _id: String(key) },
    { $set: { data, updatedAt: Date.now() } },
    { upsert: true }
  );
  return true;
}
