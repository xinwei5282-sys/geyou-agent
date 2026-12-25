import {storePicture} from "./storePicture";
import MerchantOrders from "./MerchantOrders";
import {House,UsersRound,UserRound} from "lucide-react";
import type {PageProps} from "./types";
import {isStoreProduct} from "./model";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Store,
  Trash2,
} from "lucide-react";
import type { Agency, AppState, Product } from "./types";
import { money, isProductAvailable } from "./model";
import "./storefront.css";

type Line = {
  id: string;
  name: string;
  price: number;
  picture: string;
  qty: number;
};
export type Order = {
  id: string;
  time: string;
  lines: Line[];
  name: string;
  phone: string;
  address: string;
  note: string;
  status: "待接单" | "已接单" | "已线下收款" | "已取消";
};
type ShopData = { cart: Record<string, number>; orders: Order[] };
const total = (lines: Line[]) =>
  money(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
function picture(p: Product) {
  const src = p.images?.[0] || p.image;
  if (src) return storePicture(src);
  const art =
    p.category === "寿衣"
      ? "clothes"
      : p.category === "骨灰盒"
      ? "urn"
      : p.category === "花圈"
      ? "flower"
      : "ceremony";
  return "./reference-art/shop-draft/" + art + ".png";
}
export default function Storefront({
  state,
  owner,
  page,
  internal=false, update,
  merchant = false,
  navigate,
}: {
  state: AppState;
  owner: Agency;
  page: string;
  internal?:boolean; update?:PageProps["update"];
  merchant?: boolean;
  navigate: (url: string) => void;
}) {
  const [manage,setManage]=useState(false);
  const root = "/agent/store/" + owner.id;
  const go = (next = "") => navigate(root + (next ? "/" + next : ""));
  const key = "geyou-store-v1:" + owner.id;
  const read = (): ShopData =>
    JSON.parse(localStorage.getItem(key) || '{"cart":{},"orders":[]}');
  const [data, setData] = useState(read);
  const [message, tell] = useState("");
  const [query, search] = useState("");
  const [category, select] = useState("全部");
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === key) setData(read());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => tell(""), 2000);
      return () => clearTimeout(t);
    }
  }, [message]);
  // 购物车与订单一次保存，避免提交成功后重复结算。
  function save(next: ShopData) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setData(next);
      return true;
    } catch {
      tell("保存失败，请检查浏览器存储空间");
      return false;
    }
  }
  const products = state.products
    .filter((p) => p.agencyId === owner.id && isProductAvailable(state, p))
    .sort((a, b) => Number(!!b.image) - Number(!!a.image));
  const categories = ["全部", ...new Set(products.map((p) => p.category))];
  const list = products.filter(
    (p) =>
      (category === "全部" || category === p.category) &&
      (p.name + p.category + (p.spec || "")).includes(query.trim())
  );
  const lines = products
    .filter((p) => data.cart[p.id])
    .map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      picture: picture(p),
      qty: data.cart[p.id],
    }));
  const count = lines.reduce((n, l) => n + l.qty, 0);
  function change(id: string, qty: number) {
    if (qty > 99) return tell("单项最多选择99件");
    const current = read(),
      cart = { ...current.cart };
    if (qty) cart[id] = qty;
    else delete cart[id];
    return save({ ...current, cart });
  }
  const add = (id: string) => {
    if (change(id, (data.cart[id] || 0) + 1)) tell("已加入购物车");
  };
  function submit(e: {preventDefault():void;currentTarget:HTMLFormElement}) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const field = (name: string) => String(fields.get(name) || "").trim();
    const current = read();
    if (
      !lines.length || lines.length!==Object.keys(current.cart).length ||
      JSON.stringify(current.cart) !== JSON.stringify(data.cart)
    ) {
      setData(current);
      tell("购物车有变化，请重新核对");
      go("cart");
      return;
    }
    if (!field("name")) return tell("请填写联系人");
    const order: Order = {
      id: Date.now().toString(),
      time: new Date().toLocaleString("zh-CN", { hour12: false }),
      lines,
      name: field("name"),
      phone: field("phone"),
      address: field("address"),
      note: field("note"),
      status: "待接单",
    };
    if (save({ cart: {}, orders: [order, ...current.orders] }))
      go("done/" + order.id);
  }
  const detail = products.find((p) => "item/" + p.id === page);
  const done = data.orders.find((o) => "done/" + o.id === page);
  const nav = [
    ["", "逛店", Store],
    ["cart", "购物车", ShoppingCart],
    ["orders", "我的订单", ClipboardList],
  ] as const;
  const title = merchant
    ? "商城订单"
    : page === "cart"
    ? "购物车"
    : page === "checkout"
    ? "确认订单"
    : page === "orders"
    ? "我的订单"
    : done
    ? "订单详情"
    : "商品详情";
  const empty = (text: string) => (
    <div className="gs-empty">
      {text}
      <button onClick={() => go()}>去逛逛</button>
    </div>
  );
  function items(rows: Line[], edit = false) {
    return rows.map((l) => (
      <div className="gs-line" key={l.id}>
        <img src={storePicture(l.picture)} alt="" />
        <div>
          <b>{l.name}</b>
          <div className="gs-row">
            <strong>{money(l.price)}</strong>
            {edit ? (
              <div className="gs-step">
                <button
                  aria-label={l.qty === 1 ? "移除" : "减少"}
                  onClick={() => change(l.id, l.qty - 1)}
                >
                  {l.qty === 1 ? <Trash2 size={16} /> : <Minus size={16} />}
                </button>
                {l.qty}
                <button
                  aria-label="增加"
                  onClick={() => change(l.id, l.qty + 1)}
                >
                  <Plus size={16} />
                </button>
              </div>
            ) : (
              <span>× {l.qty}</span>
            )}
          </div>
        </div>
      </div>
    ));
  }
  function receipt(o: Order) {
    return (
      <section key={o.id}>
        <div className="gs-row">
          <small>{o.time}</small>
          <b>{o.status}</b>
        </div>
        {items(o.lines)}
        <div className="gs-row">
          合计<strong>{total(o.lines)}</strong>
        </div>
        <p>
          {o.name}　{o.phone}
          <br />
          {o.address} {o.note}
        </p>
        <small>订单号 {o.id} · 线下收款</small>
        {merchant && <a style={{display:"block",marginTop:8}} href={"tel:"+o.phone}>联系顾客</a>}
        {merchant && o.status !== "已线下收款" && o.status !== "已取消" && (<>
          <button onClick={()=>{
            if(!window.confirm("确认取消此订单？"))return;
            const current=read();
            save({...current,orders:current.orders.map(x=>x.id===o.id&&x.status===o.status?{...x,status:"已取消"}:x)});
          }}>取消订单</button>
          <button
            className="gs-primary"
            onClick={() => {
              const current = read();
              if (
                o.status === "已接单" &&
                !window.confirm("确认已线下收到 " + total(o.lines) + "？")
              )
                return;
              save({
                ...current,
                orders: current.orders.map((x) =>
                  x.id === o.id && x.status === o.status
                    ? {
                        ...x,
                        status: o.status === "待接单" ? "已接单" : "已线下收款",
                      }
                    : x
                ),
              });
            }}
          >
            {o.status === "待接单" ? "确认接单" : "确认已线下收款"}
          </button></>
        )}
      </section>
    );
  }
  return (
    <main className={merchant?"gs gs-merchant":"gs"}>
      <header>
        {page ? (
          <>
            <button
              aria-label="返回"
              onClick={() =>
                merchant
                  ? navigate("/agent/me")
                  : go(page === "checkout" ? "cart" : done ? "orders" : "")
              }
            >
              <ArrowLeft />
            </button>
            {title}
          </>
        ) : (
          <>
            <img src="./reference-art/brand-lotus.png" alt="" />
            {owner.name}
            {internal&&<button aria-label="购物车" onClick={()=>go("cart")}><ShoppingCart/>{count||''}</button>}
          </>
        )}
      </header>
      {page==="cart"&&Object.keys(data.cart).filter(id=>!products.some(p=>p.id===id)).map(id=><section key={id}>商品已下架 <button onClick={()=>change(id,0)}>移除</button></section>)}
      {merchant ? (
        <>
          <section>
            <div className="gs-row">
              <button onClick={() => go()}>预览店铺</button>
              <button
                onClick={async () => {
                  const url = location.href.split("#")[0] + "#" + root;
                  try {
                    await navigator.clipboard.writeText(url);
                    tell("已复制店铺链接");
                  } catch {
                    window.prompt("复制店铺链接", url);
                  }
                }}
              >
                复制店铺链接
              </button>
            </div>
          </section>
          <MerchantOrders orders={data.orders} shop={owner.name} receipt={receipt}/>
        </>
      ) : !page ? (
        <>
          <img
            className="gs-banner"
            src="./reference-art/shop-draft/banner.png"
            alt="专业服务，安心选择"
          />
          {internal&&<section className="gs-row">
            {update&&<button onClick={()=>setManage(!manage)}>{manage?'返回商城':'商品管理'}</button>}
            <a href={'#'+root} target="_blank" rel="noopener">顾客视角</a>
            <button onClick={async()=>{const url=location.href.split('#')[0]+'#'+root;try{await navigator.clipboard.writeText(url);tell('已复制店铺链接')}catch{window.prompt('复制店铺链接',url)}}}>复制店铺链接</button>
          </section>}
          {manage&&update&&<section><h2>商品管理</h2>
            {state.products.filter(p=>p.agencyId===owner.id&&isStoreProduct(p)).map(p=><div className="gs-row" key={p.id}>
              <span>{p.name} · {money(p.price)}</span>
              {p.masterId||p.source==='平台商品'?<small>平台商品</small>:<button onClick={()=>update(s=>({...s,products:s.products.map(x=>x.agencyId===owner.id&&x.id===p.id?{...x,enabled:!x.enabled}:x)}))}>{p.enabled?'下架':'上架'}</button>}
            </div>)}</section>}
          <label className="gs-search">
            <Search size={19} />
            <input
              type="search"
              placeholder="搜索商品或服务"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="gs-cats">
            {categories.map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => select(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="gs-grid">
            {list.map((p) => (
              <article key={p.id}>
                <button onClick={() => go("item/" + p.id)}>
                  <img src={picture(p)} alt="" />
                  <b>{p.name}</b>
                </button>
                <div className="gs-row">
                  <strong>
                    {money(p.price)}
                    <small> / {p.unit}</small>
                  </strong>
                  <button
                    aria-label={"加入购物车 " + p.name}
                    onClick={() => add(p.id)}
                  >
                    <Plus size={20} />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!list.length && <p>没有符合条件的商品或服务</p>}
        </>
      ) : detail ? (
        <>
          <img className="gs-photo" src={picture(detail)} alt={detail.name} />
          <section>
            <strong>
              {money(detail.price)} / {detail.unit}
            </strong>
            <h2>{detail.name}</h2>
            <p>{detail.spec}</p>
            <p>{detail.description}</p>
            <small>商家接单后联系您确认细节，线下收款。</small>
          </section>
          <footer>
            <button onClick={() => go("cart")}>购物车 ({count})</button>
            <button className="gs-primary" onClick={() => add(detail.id)}>
              加入购物车
            </button>
          </footer>
        </>
      ) : page === "cart" || page === "checkout" ? (
        count ? (
          <form onSubmit={submit} key={page}>
            {page === "checkout" && (
              <section>
                <h2>联系信息</h2>
                <input
                  name="name"
                  placeholder="联系人"
                  required
                  maxLength={30}
                />
                <input
                  name="phone"
                  type="tel"
                  placeholder="手机号码"
                  required
                  pattern="1[0-9]{10}"
                  title="请填写11位手机号码"
                />
                <input
                  name="address"
                  placeholder="配送或服务地址（可稍后沟通）"
                />
                <input name="note" placeholder="备注，如期望送达时间" />
              </section>
            )}
            <section>
              <h2>{owner.name}</h2>
              {items(lines, page === "cart")}
              <p>
                共 {count} 件　合计 {total(lines)}
              </p>
              <small>无需在线支付，商家接单后联系您，线下收款。</small>
            </section>
            {page === "cart" ? (
              <button
                className="gs-primary"
                type="button"
                onClick={() => go("checkout")}
              >
                去结算 ({count})
              </button>
            ) : (
              <button className="gs-primary" type="submit">
                提交订单
              </button>
            )}
          </form>
        ) : (
          empty("购物车还是空的")
        )
      ) : done ? (
        <>
          <section className="gs-success">
            <CheckCircle2 size={42} />
            <h2>订单提交成功</h2>
            {done.status === "待接单"
              ? "请保持电话畅通，等待商家接单。"
              : done.status}
            <button className="gs-primary" onClick={() => go("orders")}>
              查看我的订单
            </button>
          </section>
          {receipt(done)}
        </>
      ) : page === "orders" ? (
        data.orders.length ? (
          data.orders.map(receipt)
        ) : (
          empty("暂无订单")
        )
      ) : (
        empty("当前内容已失效")
      )}
      {internal&&<footer>
        <button onClick={()=>navigate('/agent')}><House/>首页</button>
        <button onClick={()=>navigate('/agent/customers')}><UsersRound/>客户</button>
        <button aria-current="page" onClick={()=>setManage(false)}><Store/>商城</button>
        <button onClick={()=>navigate('/agent/me')}><UserRound/>我的</button>
      </footer>}
      {!merchant && !internal && ["", "cart", "orders"].includes(page) && (
        <footer>
          {nav.map(([to, label, Icon]) => (
            <button
              key={to}
              aria-current={page === to ? "page" : undefined}
              onClick={() => go(to)}
            >
              <Icon size={22} />
              {label}
              {to === "cart" && count > 0 && <em>{count}</em>}
            </button>
          ))}
        </footer>
      )}
      {message && <output>{message}</output>}
    </main>
  );
}
