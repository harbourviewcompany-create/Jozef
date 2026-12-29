import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('a new setup code signs both players out; the same code does not',async t=>{
 const {devices}=await import('../.typed-build/server/devices.js');
 const dir=mkdtempSync(join(tmpdir(),'jw371-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const auth=devices(join(dir,'d.sqlite'));
 const token=auth.pair('p1','one');
 auth.adoptSetupCode('first');assert.equal(auth.authenticate(token),'p1');
 auth.adoptSetupCode('first');assert.equal(auth.authenticate(token),'p1');
 auth.adoptSetupCode('second');assert.equal(auth.authenticate(token),undefined);
 assert.equal(auth.legacyAllowed('p1'),false);
 auth.close();
});

test('the offline list contains real files and no live endpoints',()=>{
 const sw=readFileSync('.typed-build/sw.js','utf8');
 const files=JSON.parse(sw.match(/const files=(\[.*?\]);/)[1]);
 assert.ok(files.includes('./game/main.js'));
 for(const f of files)assert.ok(f==='./'||existsSync(join('.typed-build',f)),f);
 assert.ok(!files.some(f=>/sync|changes|setup|pair/.test(f.split('/')[1]??'')));
});
