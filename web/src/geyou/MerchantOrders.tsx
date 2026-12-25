import {storePicture} from "./storePicture";
import { useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown, Search, ClipboardList } from "lucide-react";
import { money } from "./model";
import type { Order } from "./Storefront";
import "./merchant-orders.css";

const stages = ["全部", "待接单", "已接单", "已线下收款", "已取消"];
const amount = (o: Order) =>
  o.lines.reduce((sum, line) => sum + line.price * line.qty, 0);

// 只展示本店订单快照，顾客资料不进入客户档案。
export default function MerchantOrders({
  orders,
  shop,
  receipt,
}: {
  orders: Order[];
  shop: string;
  receipt: (order: Order) => ReactNode;
}) {
  const [filter, setFilter] = useState("全部");
  const [query, setQuery] = useState("");
  const [expanded, expand] = useState("");
  const [limit, setLimit] = useState(20);
  const keyword = query.trim().toLowerCase();
  const found = orders.filter((o) =>
    [o.id, o.phone, o.name, ...o.lines.map((l) => l.name)].some((v) =>
      v.toLowerCase().includes(keyword)
    )
  );
  const matches = found.filter((o) => filter === "全部" || o.status === filter);
  function reset() {
    expand("");
    setLimit(20);
  }
  return (
    <div className="mo">
      <div className="mo-shop">
        <span>{shop}</span>
        <small>一条龙商家后台</small>
      </div>
      <label className="gs-search">
        <Search size={18} />
        <input
          type="search"
          aria-label="搜索订单"
          placeholder="订单号、联系人、手机号或商品"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            reset();
          }}
        />
      </label>
      <div className="gs-cats">
        {stages.map((s) => (
          <button
            key={s}
            aria-pressed={filter === s}
            onClick={() => {
              setFilter(s);
              reset();
            }}
          >
            {s}
            <small>
              {s === "全部"
                ? found.length
                : found.filter((o) => o.status === s).length}
            </small>
          </button>
        ))}
      </div>
      <div className="mo-table">
        <div className="mo-head mo-row">
          <span>订单号 / 下单时间</span>
          <span>商品 / 服务</span>
          <span>联系人</span>
          <span>订单金额</span>
          <span>状态</span>
          <span>操作</span>
        </div>
        {matches.slice(0, limit).map((o) => {
          const active = expanded === o.id;
          const units = o.lines.reduce((n, l) => n + l.qty, 0);
          return (
            <div key={o.id} className="mo-record">
              <button
                className="mo-row"
                aria-expanded={active}
                onClick={() => expand(active ? "" : o.id)}
              >
                <span className="mo-id">
                  {o.id}
                  <small>{o.time}</small>
                </span>
                <span className="mo-product">
                  <img
                    src={storePicture(o.lines[0].picture || "/reference-art/brand-lotus.png")}
                    alt=""
                  />
                  <span>
                    {o.lines[0].name}
                    <small>
                      {o.lines.length} 项 · 共 {units} 件
                    </small>
                  </span>
                </span>
                <span className="mo-contact">
                  {o.name}
                  <small>{o.phone}</small>
                </span>
                <b className="mo-price">{money(amount(o))}</b>
                <span className="mo-status" data-stage={o.status}>
                  {o.status}
                </span>
                <span className="mo-toggle">
                  {active ? "收起" : "详情"}
                  <ChevronDown size={15} />
                </span>
              </button>
              {active && <div className="mo-detail">{receipt(o)}</div>}
            </div>
          );
        })}
        {!matches.length && (
          <div className="mo-empty">
            <ClipboardList size={36} />
            <p>{orders.length ? "没有符合条件的订单" : "暂无订单"}</p>
            {orders.length > 0 && (
              <button
                onClick={() => {
                  reset();
                  setQuery("");
                  setFilter("全部");
                }}
              >
                清除筛选
              </button>
            )}
          </div>
        )}
        {matches.length > limit && (
          <button className="mo-more" onClick={() => setLimit((n) => n + 20)}>
            加载更多（剩余 {matches.length - limit} 笔）
          </button>
        )}
      </div>
    </div>
  );
}
