// Presentation start page: pick who you are, then jump straight to that part of the system.
import { html, useState, IMG, Logo } from './ui.js';

const ICONS = {
  guest: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0',
  staff: 'M9 11a3 3 0 100-6 3 3 0 000 6zm8 0a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M13 20a6 6 0 018-5.6',
  admin: 'M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z',
  owner: 'M6 11h12v10H6zM9 11V8a3 3 0 016 0v3',
};
const Icon = ({ d }) => html`<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d} /></svg>`;

export function Portal() {
  const [pick, setPick] = useState(null);
  const go = h => { location.hash = h; };
  return html`<div class="portal">
    <img class="portal-bg" src=${IMG('waterfall')} alt="" />
    <div class="portal-in">
      <div class="portal-head"><span class="logo" style="color:#fff;justify-content:center"><${Logo} size=${44} /> DurioMira</span>
        <h1>Integrated Resort Operational & Inventory Management System</h1>
        <p>DurioMira Farm Resort, Hulu Langat · ISP640 Group 4 · CDCS2595A</p>
        <p class="portal-q">Who are you?</p></div>
      <div class="portal-cards">
        <button class="pcard" onClick=${() => go('home')}>
          <span class="pcard-ic"><${Icon} d=${ICONS.guest} /></span><b>Guest</b><span>Resort website: book and pay for a stay, then a surprise unlocks</span>
          <em>New guest: hana@gmail.my · Returning: guest@gmail.my · Guest1234</em><i>Enter →</i></button>
        <button class="pcard" onClick=${() => go('staff')}>
          <span class="pcard-ic"><${Icon} d=${ICONS.staff} /></span><b>Staff</b><span>Phone app for the 10 staff: tasks, rooms, front desk, buggy, ATVs, stock</span>
          <em>farid@gmail.my · Staff1234 (tap a role to fill)</em><i>Enter →</i></button>
        <div class=${'pcard split' + (pick === 'ao' ? ' open' : '')} role="group" aria-label="Admin and owner">
          <span class="pcard-ic"><${Icon} d=${ICONS.admin} /></span><b>Admin & Owner</b><span>Management dashboard and finance. The admin can open both; the owner signs in to finance</span>
          <div class="pcard-two">
            <button class="btn" onClick=${() => go('admin')}><${Icon} d=${ICONS.admin} />Admin dashboard</button>
            <button class="btn gold" onClick=${() => go('owner')}><${Icon} d=${ICONS.owner} />Owner finance</button>
          </div>
          <em>admin@gmail.my · Admin1234 / owner@gmail.my · Owner1234</em></div>
      </div>
      <p class="portal-foot">Tip: press the <b>Start</b> button at the bottom-left of any page to come back here.</p>
    </div></div>`;
}

export const BackToStart = () => html`<a class="back-start" href="#portal" title="Back to the start page"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7v9H3z"/></svg>Start</a>`;
