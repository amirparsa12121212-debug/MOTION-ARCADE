import { createHash } from 'node:crypto';
import { mkdir, cp, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const wasmSource = resolve(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const wasmDestination = resolve(root, 'public/mediapipe/wasm');
const modelDestination = resolve(root, 'public/models/pose_landmarker_lite.task');
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const expectedSha256 = '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';

await mkdir(wasmDestination, { recursive: true });
await mkdir(dirname(modelDestination), { recursive: true });
await cp(wasmSource, wasmDestination, { recursive: true, force: true });

const wasmFiles = await (await import('node:fs/promises')).readdir(wasmDestination);
if (!wasmFiles.some((name) => name.endsWith('.wasm')) || !wasmFiles.some((name) => name.endsWith('.js'))) {
  throw new Error('MediaPipe WASM runtime files were not found in the installed package.');
}

let modelBytes;
const response = await fetch(modelUrl, { signal: AbortSignal.timeout(120000) });
if (!response.ok) throw new Error(`Could not download MediaPipe model: HTTP ${response.status}`);
modelBytes = Buffer.from(await response.arrayBuffer());
const actualSha256 = createHash('sha256').update(modelBytes).digest('hex');
if (actualSha256 !== expectedSha256) {
  throw new Error(`MediaPipe model integrity check failed: ${actualSha256}`);
}
await writeFile(modelDestination, modelBytes);
console.log(`Prepared local MediaPipe runtime (${wasmFiles.length} files) and verified pose model (${modelBytes.length} bytes).`);
