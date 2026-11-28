// Server-side access to the processed JSON files (read once per instance).
// Read with fs (not import) so the same code works under the Vite dev
// plugin and on Vercel (vercel.json includes shared/data/** in the function).
import fs from 'node:fs';
import path from 'node:path';
import type { LinearModel } from '../../shared/model.js';

export type ModelFile = typeof import('../../shared/data/model.json') & { model: LinearModel };
export interface EnginesFile {
  sensors: string[];
  engines: { id: number; values: number[][] }[];
}

const DATA_DIR = path.join(process.cwd(), 'shared', 'data');
let modelCache: ModelFile | undefined;
let enginesCache: EnginesFile | undefined;

export function getModel(): ModelFile {
  return (modelCache ??= JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'model.json'), 'utf8')));
}

export function getEngines(): EnginesFile {
  return (enginesCache ??= JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'test-engines.json'), 'utf8')));
}
