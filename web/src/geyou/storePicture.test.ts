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
test('旧浏览器商品和订单路径适配本地与 GitHub Pages，保留外部图源',()=>{
 for(const base of ['/','/geyou-agent/']){
  for(const src of ['demo-products/a.png','/geyou-agent/geyou-agent/demo-products/a.png','https://xinwei5282-sys.github.io/geyou-agent/demo-products/a.png','http://localhost:5197/demo-products/a.png']){
   assert.equal(storePicture(src,base),base+'demo-products/a.png');
  }
  for(const src of ['data:image/png;base64,AAAA','https://example.org/demo-products/a.png'])assert.equal(storePicture(src,base),src);
 }
});
