// Stage the static entry and art beside compiler output, never over source.
import {access,copyFile,readFile,writeFile} from 'node:fs/promises';
await access('.typed-build/game/main.js');
await copyFile('game/style.css','.typed-build/game/style.css');
const declared=process.env.VERCEL_GIT_COMMIT_SHA??process.env.GITHUB_SHA??process.env.JOZEF_SOURCE_COMMIT??'';
const verified=/^[0-9a-f]{40}$/i.test(declared)?declared:null;
const entry=await readFile('index.html','utf8');
await writeFile('.typed-build/index.html',entry.replace('Living Valley · JW380','Living Valley · JW380 · '+(verified?.slice(0,8)??'local build')));

await copyFile('gpu-certification.html','.typed-build/gpu-certification.html');
await writeFile('.typed-build/gpu-certification-build.json',JSON.stringify({declaredCommit:verified,source:process.env.VERCEL_GIT_COMMIT_SHA?'vercel-git':process.env.GITHUB_SHA?'github-actions':process.env.JOZEF_SOURCE_COMMIT?'operator-declared':'unverified-local-build'}));
