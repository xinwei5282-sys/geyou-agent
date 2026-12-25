import {useState} from 'react';
import {storePicture} from './storePicture';

// 展示时才解析站点路径，保留订单中的原始快照。原图加载失败时依次尝试分类图和内嵌图标。
const placeholder='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 128"><rect width="160" height="128" fill="#f5f2e9"/><g fill="none" stroke="#8d937e" stroke-width="3"><path d="M80 91Q49 63 80 33Q111 63 80 91ZM80 91Q36 93 36 51Q55 53 66 65M80 91Q124 93 124 51Q105 53 94 65"/></g></svg>'
);
export function StoreImage({src,alt='',category,className}:{src?:string;alt?:string;category?:string;className?:string}){
  const [failed,setFailed]=useState<string[]>([]);
  const art=category==='寿衣'?'clothes':category==='骨灰盒'?'urn':category==='花圈'?'flower':category?'ceremony':'';
  const backup=art?'./reference-art/shop-draft/'+art+'.png':'./reference-art/brand-lotus.png';
  const next=[src,backup].filter(Boolean).map(path=>storePicture(path!)).find(path=>!failed.includes(path))||placeholder;
  return <img className={className} src={next} alt={alt} onError={next===placeholder?undefined:()=>setFailed(old=>old.includes(next)?old:[...old,next])}/>;
}
