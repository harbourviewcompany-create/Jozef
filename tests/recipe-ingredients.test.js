import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeIngredients} from '../.typed-build/game/recipe-ingredients.js';
import {plans} from '../.typed-build/packages/world-kernel/content.js';
test('recipe ingredient rows use canonical costs, separate ownership and clamp shortages',()=>{
 const stock={dirt:1,stone:9,grain:2};
 assert.deepEqual(recipeIngredients(plans.get('cottage').cost,stock),[
 {id:'dirt',label:'Earth',scope:'Personal',available:1,required:2,missing:1},
 {id:'stone',label:'Stone',scope:'Personal',available:9,required:1,missing:0}]);
 assert.deepEqual(recipeIngredients(plans.get('feast').cost,stock),[
 {id:'grain',label:'Barley',scope:'Shared',available:2,required:3,missing:1}]);
 assert.deepEqual(recipeIngredients({dirt:0,stone:0,grain:0},stock),[]);
});
