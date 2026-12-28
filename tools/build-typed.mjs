// Stage the static entry and art beside compiler output, never over source.
import {access,copyFile,writeFile} from 'node:fs/promises';
await access('.typed-build/game/main.js');
await copyFile('game/style.css','.typed-build/game/style.css');
await copyFile('index.html','.typed-build/index.html');

await copyFile('gpu-certification.html','.typed-build/gpu-certification.html');
const declared=process.env.GITHUB_SHA??process.env.JOZEF_SOURCE_COMMIT??'';
await writeFile('.typed-build/gpu-certification-build.json',JSON.stringify({declaredCommit:/^[0-9a-f]{40}$/i.test(declared)?declared:null,source:process.env.GITHUB_SHA?'github-actions':process.env.JOZEF_SOURCE_COMMIT?'operator-declared':'unverified-local-build'}));
