// Owner finance page inside the owner dashboard: revenue, expenses and profit. No time lock.
import { html, useState, useEffect, RM, todayStr, fmtDate, Field, toast, ask, DataTable, FormModal, Bars, Columns, Legend, Stat, Logo, Loading } from './ui.js';
import { api } from './api.js';

const C = { stays: '#1f3d2b', activities: '#8fa98a', durian: '#b8924a', expenses: '#b3412e' };
const o = (m, p, b) => api(m, p, b);

function useOwner(path, deps = []) {
  const [d, setD] = useState(null); const [n, setN] = useState(0); const [err, setErr] = useState(null);
  useEffect(() => { let live = true; o('GET', path).then(x => live && setD(x)).catch(e => live && setErr(e.message)); return () => { live = false; }; }, [path, n, ...deps]);
  return [d, () => setN(x => x + 1), err];
}

export function OwnerVault() {
  return html`<div class="vault-bar"><span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/></svg> Owner finance · revenue, expenses and profit</span></div><${Money} />`;
}

function Money() {
  const [s] = useOwner('/owner/summary');
  const [period, setPeriod] = useState('monthly'); const [date, setDate] = useState(todayStr());
  const [f, reloadF] = useOwner(`/owner/finance?period=${period}&date=${date}`); const [ex, reloadE] = useOwner('/owner/expenses');
  const [form, setForm] = useState(null);
  if (!s) return html`<${Loading} />`;
  const all = () => { reloadF(); reloadE(); };
  const k = v => v >= 1000 ? 'RM ' + (v / 1000).toFixed(1) + 'k' : RM(v);
  return html`
    <div class="stats">
      <${Stat} label="Collected today" value=${RM(s.collected_today)} note="bookings and sales made today" />
      <${Stat} label="Income this month" value=${RM(s.month.income)} note=${`net ${RM(s.month.net)}`} />
      <${Stat} label="Expenses this month" value=${RM(s.month.expenses)} note="recorded costs" />
      <${Stat} label="Profit margin" value=${s.month.income ? Math.round(s.month.net / s.month.income * 100) + '%' : '—'} note="this month" alert=${s.month.net < 0} />
      <${Stat} label="Booked ahead" value=${RM(s.upcoming)} note="future stays and activities" />
      <${Stat} label="Year to date" value=${RM(s.year.income)} note=${`net ${RM(s.year.net)}`} />
    </div>
    <div class="panels">
      <div class="panel full"><h3>Income and expenses, last 6 months</h3>
        <div class="dual">${s.months.map(m => { const inc = m.stays + m.activities + m.durian; const max = Math.max(1, ...s.months.map(x => Math.max(x.stays + x.activities + x.durian, x.expenses))); return html`<div class="dual-c" title=${`${m.label}: income ${RM(inc)}, expenses ${RM(m.expenses)}, net ${RM(m.net)}`}><div class="dual-bars"><div class="stack" style=${`height:${inc / max * 100}%`}><i style=${`flex:${m.stays};background:${C.stays}`}></i><i style=${`flex:${m.activities};background:${C.activities}`}></i><i style=${`flex:${m.durian};background:${C.durian}`}></i></div><div class="exp" style=${`height:${m.expenses / max * 100}%`}></div></div><b class=${m.net < 0 ? 'neg' : ''}>${k(m.net)}</b><span>${m.label}</span></div>`; })}</div>
        <${Legend} items=${[['Stays', C.stays], ['Activities', C.activities], ['Durian', C.durian], ['Expenses', C.expenses]]} /><p class="small muted">Figure above each month is net profit.</p></div>
      <div class="panel"><h3>Accommodation income by unit, this month</h3><${Bars} items=${s.byUnit.sort((a, b) => b.revenue - a.revenue).map(u => ({ label: u.name, value: u.revenue }))} colors=${[C.stays]} fmt=${RM} /></div>
      <div class="panel"><h3>Period report</h3>
        <div class="tools"><${Field} label="Period"><select value=${period} onChange=${e => setPeriod(e.target.value)}><option value="daily">Day</option><option value="weekly">Week</option><option value="monthly">Month</option></select></${Field}><${Field} label="Date in period"><input type="date" value=${date} onInput=${e => setDate(e.target.value)} /></${Field}></div>
        ${f && html`<p class="small muted">${fmtDate(f.from)} to ${fmtDate(f.to)}</p><div class="summary">${[['Accommodation', f.stays], ['Activities', f.activities], ['Durian', f.durian], ['Expenses', -f.expenses]].map(([a, b]) => html`<div><span>${a}</span><b>${RM(b)}</b></div>`)}<div class="tot"><span>Net</span><span>${RM(f.net)}</span></div></div>
          <h4 class="mt">Activity sales</h4><${Bars} items=${f.byActivity.filter(a => a.revenue > 0).sort((a, b) => b.revenue - a.revenue).map(a => ({ label: a.name, value: a.revenue }))} colors=${[C.activities]} fmt=${RM} />`}</div>
      <div class="panel full"><h3>Expenses</h3><${DataTable} rows=${ex} search=${['description', 'category']} sort=${{ k: 'date', dir: -1 }} filters=${[{ k: 'category', label: 'Category', options: ['Utilities', 'Supplies', 'Maintenance', 'Marketing', 'Other'] }]}
        tools=${html`<button class="btn" style="align-self:end" onClick=${() => setForm({})}>Add expense</button>`}
        columns=${[{ k: 'date', label: 'Date', render: e => fmtDate(e.date) }, { k: 'category', label: 'Category' }, { k: 'description', label: 'Description' }, { k: 'amount', label: 'Amount', num: true, render: e => RM(e.amount) }]}
        actions=${e => html`<button class="btn sm ghost" onClick=${() => setForm(e)}>Edit</button><button class="btn sm link" onClick=${async () => { if (await ask('Delete this expense?', { ok: 'Delete', danger: true })) { try { await o('DELETE', `/owner/expenses/${e.id}`); toast('Expense deleted'); all(); } catch (x) { toast(x.message, 'error'); } } }}>Delete</button>`} /></div>
    </div>
    ${form && html`<${FormModal} title=${form.id ? 'Edit expense' : 'Add expense'} fields=${[{ k: 'date', label: 'Date', type: 'date', required: true, default: todayStr() }, { k: 'category', label: 'Category', type: 'select', options: ['Utilities', 'Supplies', 'Maintenance', 'Marketing', 'Other'], required: true, default: 'Supplies' }, { k: 'description', label: 'Description' }, { k: 'amount', label: 'Amount (RM)', type: 'number', min: 0, step: 'any', required: true }]} initial=${form} onClose=${() => setForm(null)}
      onSubmit=${async v => { form.id ? await o('PUT', `/owner/expenses/${form.id}`, v) : await o('POST', '/owner/expenses', v); toast('Expense saved'); all(); }} />`}`;
}
