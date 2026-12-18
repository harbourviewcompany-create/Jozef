// Stage the static entry and art beside compiler output, never over source.
import {access,copyFile} from 'node:fs/promises';
await access('.typed-build/game/main.js');
await copyFile('game/style.css','.typed-build/game/style.css');
await copyFile('index.html','.typed-build/index.html');
