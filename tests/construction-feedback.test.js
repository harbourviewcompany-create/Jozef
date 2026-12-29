import test from 'node:test';import assert from 'node:assert/strict';
import {constructionMessage} from '../.typed-build/game/construction-feedback.js';
test('only recognized construction intents have a receipt presentation label',()=>{
 assert.equal(constructionMessage({type:'build',material:'stone'}),'Stone placed');
 assert.equal(constructionMessage({type:'settle',plan:'cottage'}),'Cottage built');
 assert.equal(constructionMessage({type:'pitch'}),'Football pitch opened');
 for(const c of [null,{}, {type:'move'}, {type:'mine'}, {type:'build',material:'invalid'}, {type:'settle',plan:'invalid'}])assert.equal(constructionMessage(c),undefined);
});
