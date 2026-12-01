import {useState} from 'react';
import type {AppState, Customer, Staff} from './types';
import {canAccessSalesRecord, money} from './model';
import {paperPlanTotal} from './agentPackageSource';
import './customer-statistics.css';

const monthFormat = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit'});
function monthOf(date: string) {
  const timestamp = new Date(date);
  if (!Number.isFinite(timestamp.getTime())) return '';
  const parts = monthFormat.formatToParts(timestamp);
  return parts.find(part => part.type === 'year')?.value + '-' + parts.find(part => part.type === 'month')?.value;
}

const stages = ['待跟进', '跟进中', '已成交', '未成交'] as const;
const quoteStatuses = ['待核价', '待确认', '已确认'] as const;

export function CustomerStatistics({state, staff, customers, detail, onOpen}: {
  state: AppState;
  staff: Staff;
  customers: Customer[];
  detail: boolean;
  onOpen: () => void;
}) {
  const [month, setMonth] = useState('');
  const ownerByCustomer = new Map(customers.map(customer => [customer.id, customer.ownerId]));
  // 接待工作台的套餐报价取自接待清单，客户和报价共用已有访问规则。
  const quotes = (state.consultations || []).flatMap(record => {
    const plan = record.agent?.paperPlan;
    const owner = ownerByCustomer.get(record.customerId || '');
    if (!plan || !owner || !canAccessSalesRecord(state, staff, record)) return [];
    const status = plan.confirmedAt ? '已确认' : plan.pricesChecked ? '待确认' : '待核价';
    return [{owner, month: monthOf(plan.updatedAt), status, amount: paperPlanTotal(plan)}];
  });
  const datedCustomers = customers.map(customer => ({...customer, month: monthOf(customer.createdAt)}));
  const months = [...new Set([...datedCustomers, ...quotes].map(record => record.month).filter(Boolean))].sort().reverse();
  const selectedCustomers = detail && month ? datedCustomers.filter(customer => customer.month === month) : datedCustomers;
  const selectedQuotes = detail && month ? quotes.filter(quote => quote.month === month) : quotes;
  const confirmed = selectedQuotes.filter(quote => quote.status === '已确认').length;
  const active = selectedCustomers.filter(customer => customer.stage === '跟进中').length;
  const staffById = new Map(state.staff.filter(member => member.agencyId === staff.agencyId).map(member => [member.id, member.name]));
  const owners = [...new Set([...selectedCustomers.map(customer => customer.ownerId), ...selectedQuotes.map(quote => quote.owner)])];

  return <div className="customer-statistics">
    {detail && <label className="customer-statistics-filter">统计月份
      <select value={month} onChange={event => setMonth(event.target.value)}>
        <option value="">全部月份</option>
        {months.map(value => <option key={value}>{value}</option>)}
      </select>
    </label>}
    <section className="customer-statistics-card">
      <div className="customer-statistics-heading"><h2>{detail ? '客户概览' : '客户统计'}</h2>
        {!detail && <button type="button" onClick={onOpen}>查看详情 ›</button>}
      </div>
      <dl className="customer-statistics-metrics">
        <div><dt>客户档案</dt><dd>{selectedCustomers.length}</dd></div>
        <div><dt>其中跟进中</dt><dd>{active}</dd></div>
        <div><dt>套餐报价</dt><dd>{selectedQuotes.length}</dd></div>
      </dl>
    </section>
    {detail && <>
      <section className="customer-statistics-card">
        <h2>套餐报价状态</h2>
        {selectedQuotes.length ? <>
          <p className="customer-statistics-confirmed">已确认 {confirmed}/{selectedQuotes.length} 份（{Math.round(100 * confirmed / selectedQuotes.length)}%）</p>
          <table><thead><tr><th scope="col">状态</th><th scope="col">份数</th><th scope="col">报价金额</th></tr></thead>
            <tbody>{quoteStatuses.map(status => {
              const matches = selectedQuotes.filter(quote => quote.status === status);
              return <tr key={status}><th scope="row">{status}</th><td>{matches.length}</td><td>{money(matches.reduce((sum, quote) => sum + quote.amount, 0))}</td></tr>;
            })}</tbody>
          </table>
          <p>金额按接待套餐报价汇总。</p>
        </> : <p>当前范围暂无套餐报价。</p>}
      </section>
      <section className="customer-statistics-card">
        <h2>客户状态</h2>
        <dl className="customer-statistics-status">{stages.map(stage => <div key={stage}><dt>{stage}</dt><dd>{selectedCustomers.filter(customer => customer.stage === stage).length} 条</dd></div>)}</dl>
      </section>
      {staff.role === '老板' && <section className="customer-statistics-card">
        <h2>员工记录分布</h2>
        {owners.length ? <table><thead><tr><th scope="col">员工</th><th scope="col">档案</th><th scope="col">报价</th><th scope="col">已确认</th></tr></thead>
          <tbody>{owners.map(owner => {
            const files = selectedCustomers.filter(customer => customer.ownerId === owner).length;
            const staffQuotes = selectedQuotes.filter(quote => quote.owner === owner);
            return {owner, files, quoted: staffQuotes.length, accepted: staffQuotes.filter(quote => quote.status === '已确认').length};
          }).sort((a, b) => b.files - a.files).map(row => <tr key={row.owner}><th scope="row">{staffById.get(row.owner) || '历史归属'}</th><td>{row.files}</td><td>{row.quoted}</td><td>{row.accepted}</td></tr>)}</tbody>
        </table> : <p>当前范围暂无员工记录。</p>}
      </section>}
      <section className="customer-statistics-card">
        <h2>月份分布</h2>
        {months.length ? <table><thead><tr><th scope="col">月份</th><th scope="col">建档（条）</th><th scope="col">报价更新（份）</th></tr></thead>
          <tbody>{months.filter(value => !month || value === month).map(value => <tr key={value}><th scope="row">{value}</th><td>{datedCustomers.filter(customer => customer.month === value).length}</td><td>{quotes.filter(quote => quote.month === value).length}</td></tr>)}</tbody>
        </table> : <p>当前范围暂无月份记录。</p>}
      </section>
    </>}
  </div>;
}
