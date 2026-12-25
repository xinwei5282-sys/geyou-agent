// Pages 构建会给商品图添加站点前缀，旧浏览器订单中还可能保留相对路径。
export function storePicture(src:string, base = new URL('.',document.baseURI).pathname) {
  // 兼容旧版本写入的绝对地址、重复项目名及开发环境缺少前缀的路径。
  const known=src.match(/^(?:(?:https?:)?\/\/(?:xinwei5282-sys\.github\.io|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?))?(?:\.\/|\/)?(?:geyou-agent\/)*((?:demo-products|agent-products|reference-art)\/.+)$/i);
  if(known)return base+known[1];
  if (!src.startsWith('/') && !src.startsWith('./')) return src;
  if (src.startsWith('//')) return src;
  const path=src.replace(/^\.\//,'/');
  return path.startsWith(base)?path:base+path.slice(1);
}
