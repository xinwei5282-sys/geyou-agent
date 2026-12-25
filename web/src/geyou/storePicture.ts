// Pages 构建会给商品图添加站点前缀，旧浏览器订单中还可能保留相对路径。
export function storePicture(src:string, base = new URL('.',document.baseURI).pathname) {
  if (!src.startsWith('/') && !src.startsWith('./')) return src;
  if (src.startsWith('//')) return src;
  const path=src.replace(/^\.\//,'/');
  return path.startsWith(base)?path:base+path.slice(1);
}
