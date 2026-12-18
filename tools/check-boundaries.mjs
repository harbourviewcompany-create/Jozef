import ts from 'typescript';
import {readdir,readFile} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
const root=resolve('packages');
const allowed={ 'world-kernel':new Set(['world-kernel']),runtime:new Set(['runtime','world-kernel']),persistence:new Set(['persistence','runtime']),presentation:new Set(['presentation','world-kernel']) };
const errors=[];
async function scan(dir){for(const e of await readdir(dir,{withFileTypes:true})){const file=resolve(dir,e.name);if(e.isDirectory()){await scan(file);continue;}if(/\.[cm]?js$/.test(e.name))errors.push(file+': executable JavaScript in TypeScript source');
if(!e.name.endsWith('.ts'))continue;const layer=relative(root,file).split('/')[0];const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true);function check(spec){if(!spec.startsWith('.')){errors.push(file+': external dependency '+spec);return;}const target=relative(root,resolve(dirname(file),spec)).split('/')[0];if(!allowed[layer]?.has(target))errors.push(file+': forbidden dependency '+spec);if(layer==='presentation'&&target==='world-kernel'&&!['../world-kernel/index.js','../world-kernel/contracts.js'].includes(spec))errors.push(file+': non-public projection dependency '+spec);}
function visit(n){if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier))check(n.moduleSpecifier.text);if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&n.expression.text==='require')))errors.push(file+': dynamic module loading forbidden');ts.forEachChild(n,visit);}visit(source);}}
await scan(root);
for(const entry of await readdir('game',{recursive:true})){
 if(/\.[cm]?js$/.test(entry))errors.push(entry+': game JavaScript must be compiled');
}
if(errors.length)throw Error(errors.join('\n'));console.log('Engine layer boundaries passed');
