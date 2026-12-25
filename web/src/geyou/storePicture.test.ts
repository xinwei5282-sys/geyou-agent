import test from 'node:test';
import assert from 'node:assert/strict';
import {storePicture} from './storePicture';
test('商城商品图和历史订单图只添加一次 Pages 前缀',()=>{
 const base='/geyou-agent/';
 for(const path of ['/demo-products/a.png','./demo-products/a.png','/geyou-agent/demo-products/a.png','./geyou-agent/demo-products/a.png']){
   assert.equal(storePicture(path,base),base+'demo-products/a.png');
 }
 assert.equal(storePicture('/demo-products/a.png','/'),'/demo-products/a.png');
 assert.equal(storePicture('https://example.org/a.png',base),'https://example.org/a.png');
});
