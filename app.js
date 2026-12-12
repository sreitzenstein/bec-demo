import { eventDescription, initialState, phases, transition } from './simulation.js';

const key = 'bec-vorfuehrung-v1';
const data = await fetch('/scenario.json').then(response => response.json());
const channel = new BroadcastChannel(key);
const notice = data.mails.find(mail => mail.id === 'messenger-notice');
const routes = {
  dashboard: ['🏠︎', 'vorfuehrung'],
  supplier: ['Falkenwerk Mail', 'mail.falkenwerk.de'],
  'supplier-login': ['Falkenwerk Mail', 'mail.falkenwerk.de/login'],
  messenger: ['Messenger', 'messnger.com/login'],
  incident: ['FW Dashboard', 'kx7v3.to/ops/sessions/fw'],
  customer: ['Nordkai Mail', 'mail.nordkai.de'],
  finance: ['Buchhaltung', 'finanzen.nordkai.de'],
};
const view = document.querySelector('#view');
const toast = document.querySelector('#toast');
let toastTimer;
let previousRoute;

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 4500);
}
let mailbox = 'inbox';
let messengerScreen = 'expired';
const demoPassword = 'hallo1!';
let passwordProgress = 0;
const replyText = data.paymentChange.mail.body;
let replyOpen = false;
let replyProgress = 0;
let selectedMail;
let mailSearch = '';

const readState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && ['FRAUD_DETECTED', 'PAYMENT_BLOCKED'].includes(saved.currentPhase)) {
      saved.currentPhase = 'PAYMENT_REVIEW';
      saved.invoices[0].status = 'In Prüfung';
      saved.events = saved.events.filter(event => !['detect', 'block'].includes(event.eventType));
    }
    if (saved && Object.hasOwn(phases, saved.currentPhase)) {
      delete saved.scenarioType;
      if (!saved.mails.some(mail => mail.id === notice.id)) saved.mails.push(notice);
      const oldAccount = saved.users.find(user => user.id === 'lena' && user.name === 'Lena Vogt');
      saved.companies.find(company => company.id === 'supplier').domain = data.companies.find(company => company.id === 'supplier').domain;
      if (oldAccount) oldAccount.name = data.users.find(user => user.id === oldAccount.id).name;
      const originalReference = data.invoices[0].originalAccountReference;
      const replacementReference = data.paymentChange.accountReference;
      const invoice = saved.invoices[0];
      if (saved.currentPhase === 'PAYMENT_SIMULATED' && invoice.status === 'Fehlzahlung') {
        invoice.status = 'Abgeschlossen';
      }
      const referenceChanged = invoice.currentAccountReference !== invoice.originalAccountReference;
      const oldReplacement = invoice.currentAccountReference;
      invoice.originalAccountReference = originalReference;
      invoice.currentAccountReference = referenceChanged ? replacementReference : originalReference;
      for (const mail of saved.mails) {
        const fixture = mail.id === data.paymentChange.mail.id ? data.paymentChange.mail : data.mails.find(item => item.id === mail.id);
        if (fixture) mail.body = fixture.body;
      }
      if (referenceChanged && oldReplacement !== replacementReference) {
        for (const transaction of saved.transactions) {
          if (transaction.accountReference === oldReplacement) transaction.accountReference = replacementReference;
        }
      }
      for (const event of saved.events) {
        event.description = eventDescription(event.eventType, invoice.currentAccountReference) || event.description;
      }
      return saved;
    }
  } catch {
    // Start with the fixtures if the stored JSON cannot be read.
  }
  return initialState(data);
};
const money = amount => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(amount);
const time = timestamp => new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(timestamp));
const text = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const button = (action, label, enabled = true) => `<button data-action="${action}" ${enabled ? '' : 'disabled'}>${label}</button>`;
const link = (route, label) => `<a class="button" href="#${route}">${label}</a>`;
const heading = (title, subtitle) => `<header class="page-heading"><h1>${title}</h1><p>${subtitle}</p></header>`;
const account = (state, userId) => state.users.find(person => person.id === userId)
  ?? data.users.find(person => person.id === userId);
const accountName = (state, userId) => account(state, userId).name;
const email = (state, userId) => {
  const user = account(state, userId);
  if (user.address) return user.address;
  const company = state.companies.find(item => item.id === user.companyId);
  return `${user.name.toLowerCase().replace(' ', '.')}@${company.domain}`;
};
const log = state => `<section class="panel"><h2>Ereignisprotokoll</h2>${state.events.length
  ? `<ol class="timeline">${state.events.map(event => `<li><time>${time(event.timestamp)}</time><div><strong>${text(event.actor)}</strong><p>${text(event.description)}</p><small>${phases[event.previousState]} → ${phases[event.nextState]}</small></div></li>`).join('')}</ol>`
  : '<p>Die Vorführung wurde noch nicht gestartet.</p>'}</section>`;

function dashboard(state) {
  const damage = state.transactions.reduce((sum, item) => sum + item.amount, 0);
  const next = {
    INITIAL: button('start', 'Vorführung starten'),
    INVOICE_PENDING: link('supplier', 'Zum Lieferantenpostfach'),
    ACCOUNT_COMPROMISED_MOCK: link('incident', 'FW Dashboard öffnen'),
    BEC_EVENT_SIMULATED: link('customer', 'Zum Unternehmenspostfach'),
    PAYMENT_REVIEW: link('finance', 'Zur Zahlungsprüfung'),
  };
  return heading('Business Email Compromise', 'Falkenwerk Technik und Nordkai Anlagenbau · Rechnung FW-2026-041') + `
    <div class="metrics">
      <section class="panel"><span>Aktueller Stand</span><strong aria-live="polite">${phases[state.currentPhase]}</strong></section>
      <section class="panel"><span>Rechnungsbetrag</span><strong>${money(state.invoices[0].amount)}</strong></section>
      <section class="panel"><span>Schaden</span><strong>${money(damage)}</strong></section>
    </div>
    <section class="panel"><h2>Ablauf</h2>
      <div class="actions">${next[state.currentPhase] ?? ''}${button('reset', 'Zurücksetzen')}</div>
    </section>${log(state)}`;
}

function mailView(state, route) {
  const supplier = route === 'supplier';
  const user = state.users.find(item => item.companyId === route);
  const invoice = state.invoices[0];
  const folderMails = state.mails.filter(mail => (mailbox === 'inbox' ? mail.recipientId : mail.senderId) === user.id);
  const query = mailSearch.trim().toLocaleLowerCase('de');
  const visible = folderMails.filter(mail => {
    const correspondent = mailbox === 'inbox' ? mail.senderId : mail.recipientId;
    const searchText = [mail.subject, mail.body, email(state, correspondent)].join(' ');
    return searchText.toLocaleLowerCase('de').includes(query);
  }).reverse();
  const current = visible.find(mail => mail.id === selectedMail) ?? visible[0];
  const thread = current ? state.mails.filter(mail => mail.threadId === current.threadId && mail.id !== current.id) : [];
  const isNotice = current?.id === notice.id;
  const controls = isNotice
    ? link('messenger', 'Messenger öffnen')
    : !supplier && state.currentPhase === 'BEC_EVENT_SIMULATED'
      ? link('finance', 'Zur Buchhaltung') : '';
  const folderLabel = mailbox === 'inbox' ? 'Posteingang' : 'Gesendet';
  const scriptedReply = current?.threadId === 'invoice' && state.currentPhase === 'ACCOUNT_COMPROMISED_MOCK';
  return `
    <section class="mail-app" aria-label="Postfach">
      <header class="mail-header">
        <div class="mail-identity"><span class="mail-mark" aria-hidden="true">✉</span><strong>${supplier ? 'Falkenwerk Mail' : 'Nordkai Mail'}</strong></div>
        <span class="mail-account" title="${text(email(state, user.id))}">${text(user.name)}</span>
      </header>
      <div class="mail">
        <nav class="mail-folders" aria-label="Mailordner">
          <h2>Ordner</h2>
          <button data-folder="inbox" aria-pressed="${mailbox === 'inbox'}"><span aria-hidden="true">▤</span> Posteingang</button>
          <button data-folder="sent" aria-pressed="${mailbox === 'sent'}"><span aria-hidden="true">↗</span> Gesendet</button>
        </nav>
        <section class="mail-list" aria-label="${folderLabel}">
          <div class="mail-list-header">
            <h2>${folderLabel}</h2>
            <input id="mail-search" type="search" aria-label="Ordner durchsuchen" placeholder="Suchen" value="${text(mailSearch)}">
          </div>
          ${visible.map(mail => {
            const correspondent = mailbox === 'inbox' ? mail.senderId : mail.recipientId;
            return `<button class="message" data-mail="${text(mail.id)}" aria-pressed="${current.id === mail.id}">
              <span class="message-row"><strong>${text(accountName(state, correspondent))}</strong><time datetime="${text(mail.timestamp)}">${new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' }).format(new Date(mail.timestamp))}</time></span>
              <span>${text(mail.subject)}</span><small>${text(mail.body)}</small>
            </button>`;
          }).join('') || (query ? '<p>Keine passenden Nachrichten.</p>' : '<p>Keine Nachrichten in diesem Ordner.</p>')}
        </section>
        <article class="message-body">
          ${supplier && current ? `<div class="mail-actions" role="group" aria-label="Nachrichtenaktionen">
            ${button('open-reply', '<span aria-hidden="true">↶</span> Antworten')}
            ${button('forward', '<span aria-hidden="true">↪</span> Weiterleiten', false)}
          </div>` : ''}
          ${current ? `<h2>${text(current.subject)}</h2>
            <div class="mail-sender">
              <span class="mail-avatar" aria-hidden="true">${text(accountName(state, current.senderId).split(' ').map(part => part[0]).join(''))}</span>
              <div><strong>${text(accountName(state, current.senderId))}</strong><p class="meta">${text(email(state, current.senderId))}<br>An ${text(email(state, current.recipientId))} · ${time(current.timestamp)}</p></div>
            </div>
            ${isNotice ? '' : `<div class="attachment"><strong>${text(invoice.id)}</strong><span>${money(invoice.amount)} · ${text(invoice.status)}</span></div>`}
            <p>${text(current.body)}</p>` : '<h2>Keine Nachricht</h2>'}
          ${thread.length ? `<details><summary>Weitere Nachrichten im Verlauf (${thread.length})</summary>${thread.map(mail => `<p><strong>${text(email(state, mail.senderId))}</strong> · ${time(mail.timestamp)}<br>${text(mail.body)}</p>`).join('')}</details>` : ''}
          ${supplier && current && replyOpen
            ? `<section class="mail-reply" aria-label="Antwort">
                <label for="${scriptedReply ? 'reply-body' : 'draft-body'}">Antwort</label>
                <textarea id="${scriptedReply ? 'reply-body' : 'draft-body'}" rows="5" ${scriptedReply ? 'readonly' : ''}>${scriptedReply ? text(replyText.slice(0, replyProgress)) : ''}</textarea>
                <div class="actions">${button('change', '<span aria-hidden="true">➤</span> Senden', scriptedReply && replyProgress === replyText.length)}</div>
              </section>` : ''}
          ${controls ? `<div class="actions">${controls}</div>` : ''}
        </article>
      </div>
    </section>`;
}

function messenger(state) {
  return `
    <section class="messenger-app" aria-labelledby="messenger-title">
      <div class="messenger-mark" aria-hidden="true">✦</div>
      <p class="messenger-brand">Messenger</p>
      ${messengerScreen === 'success'
        ? `<h1 id="messenger-title" tabindex="-1">Anmeldung erfolgreich</h1>
          <p>Sie können die Seite nun schließen.</p>`
        : messengerScreen === 'signin'
        ? `<h1 id="messenger-title" tabindex="-1">Anmelden</h1>
          <div class="signin-fields">
            <label>E-Mail <input type="text" value="${text(email(state, 'lena'))}" readonly></label>
            <label>Passwort <input id="demo-password" type="password" value="${demoPassword.slice(0, passwordProgress)}" readonly autocomplete="off"></label>
          </div>
          <div class="actions">${button('compromise', 'Anmelden')}</div>`
        : `<h1 id="messenger-title">Ihre Messenger-Anmeldung ist abgelaufen.</h1>
          <div class="actions">${button('show-signin', 'Erneut anmelden')}</div>`}
    </section>`;
}

function supplierLogin(state) {
  return `
    <section class="messenger-app" aria-labelledby="supplier-login-title">
      <div class="messenger-mark" aria-hidden="true">✉</div>
      <p class="messenger-brand">Falkenwerk Mail</p>
      <h1 id="supplier-login-title">Bei Falkenwerk Mail anmelden</h1>
      <div class="signin-fields">
        <label>E-Mail <input type="text" value="${text(email(state, 'lena'))}" readonly></label>
        <label>Passwort <input type="password" value="${demoPassword}" readonly autocomplete="off"></label>
      </div>
      <div class="actions">${link('supplier', 'Anmelden')}</div>
    </section>`;
}

function incident(state) {
  const account = state.users[0];
  const sessionEvent = state.events.find(event => event.eventType === 'compromise');
  const incoming = state.transactions.filter(item => item.accountReference === data.paymentChange.accountReference);
  const balance = incoming.reduce((total, item) => total + item.amount, 0);
  return `
    <section class="console" aria-label="FW Dashboard">
      <header class="console-header"><strong>FW Dashboard</strong><span>falkenwerk.de</span></header>
      <div class="console-content">
        <h1>Sitzungsprotokoll</h1>
        <pre class="console-output">${sessionEvent
          ? `[${time(sessionEvent.timestamp)}] SESSION_RECEIVED
Konto          ${text(email(state, account.id))}
Anwendung      Messenger
Passwort       ${demoPassword}
Status         Sitzung verfügbar`
          : 'Bereit · keine Sitzung im Protokoll'}</pre>
        <h2>Konten</h2>
        <table>
          <thead><tr><th>Konto</th><th>Status</th></tr></thead>
          <tbody><tr><td><code>${text(email(state, account.id))}</code></td><td>${sessionEvent ? 'Sitzung verfügbar' : 'Aktiv'}</td></tr></tbody>
        </table>
        <h2>Vorgänge</h2>
        <table>
          <thead><tr><th>Rechnung</th><th>Vorgang</th><th>Aktion</th></tr></thead>
          <tbody><tr><td>${text(state.invoices[0].id)}</td><td>Falkenwerk Mail</td><td>${sessionEvent ? link('supplier-login', 'Postfach öffnen') : 'Keine Sitzung verfügbar'}</td></tr></tbody>
        </table>
      </div>
    </section>
    <section class="console account-balance" aria-labelledby="balance-title">
      <header class="console-header"><strong id="balance-title">Kontostand</strong><code>${text(data.paymentChange.accountReference)}</code></header>
      <div class="console-content">
        <p class="balance-amount" aria-live="polite">${money(balance)}</p>
        <h2>Zahlungseingänge</h2>
        ${incoming.length
          ? `<table><thead><tr><th>Zeitpunkt</th><th>Rechnung</th><th>Betrag</th></tr></thead><tbody>${incoming.map(item => `<tr><td>${time(item.timestamp)}</td><td>${text(item.invoiceId)}</td><td>+ ${money(item.amount)}</td></tr>`).join('')}</tbody></table>`
          : '<p>Keine Zahlungseingänge.</p>'}
      </div>
    </section>`;
}

function finance(state) {
  const invoice = state.invoices[0];
  const supplier = state.companies.find(company => company.id === invoice.supplierId);
  const controls = {
    BEC_EVENT_SIMULATED: button('review', 'Zahlungsprüfung starten'),
    PAYMENT_REVIEW: button('pay', 'Zahlung freigeben'),
  };
  return heading('Rechnungen', 'Nordkai Anlagenbau') + `
    <section class="panel"><h2>Rechnung ${text(invoice.id)}</h2>
    <dl><dt>Lieferant</dt><dd>${text(supplier.name)}</dd><dt>Betrag</dt><dd>${money(invoice.amount)}</dd><dt>Status</dt><dd>${text(invoice.status)}</dd><dt>Hinterlegte Zahlungsreferenz</dt><dd><code>${text(invoice.originalAccountReference)}</code></dd><dt>Zahlungsreferenz im Vorgang</dt><dd><code>${text(invoice.currentAccountReference)}</code></dd></dl>
    ${controls[state.currentPhase] ? `<div class="actions">${controls[state.currentPhase]}</div>` : ''}
    </section>
    <section class="panel"><h2>Transaktionshistorie</h2>
    ${state.transactions.length ? `<table><thead><tr><th>Zeitpunkt</th><th>Referenz</th><th>Betrag</th><th>Status</th></tr></thead><tbody>${state.transactions.map(item => `<tr><td>${time(item.timestamp)}</td><td><code>${text(item.accountReference)}</code></td><td>${money(item.amount)}</td><td>Gebucht</td></tr>`).join('')}</tbody></table>` : '<p>Keine Zahlungen gebucht.</p>'}
    </section>`;
}

function render() {
  const requested = location.hash.slice(1);
  const route = Object.hasOwn(routes, requested) ? requested : 'dashboard';
  const state = readState();
  if (route !== previousRoute) {
    if (route === 'incident') showToast('Perspektivwechsel · Angreifer');
    if (previousRoute === 'incident' && route === 'customer') showToast('Perspektivwechsel · Buchhaltung');
    previousRoute = route;
  }
  document.querySelector('#tabs').innerHTML = Object.entries(routes).filter(([id]) => id !== 'supplier-login').map(([id, [title]]) => {
    const active = route === id || (id === 'supplier' && route === 'supplier-login');
    return `<a href="#${active ? route : id}" ${active ? 'aria-current="page"' : ''}>${title}</a>`;
  }).join('');
  const address = routes[route][1];
  document.querySelector('#address').textContent = `https://${address}${address.includes('/') ? '' : '/'}`;
  if (route === 'dashboard') view.innerHTML = dashboard(state);
  else if (route === 'supplier-login') view.innerHTML = supplierLogin(state);
  else if (route === 'messenger') view.innerHTML = messenger(state);
  else if (route === 'incident') view.innerHTML = incident(state);
  else if (route === 'finance') view.innerHTML = finance(state);
  else view.innerHTML = mailView(state, route);
}

async function commit(update) {
  const write = () => {
    const current = readState();
    const next = update(current);
    if (next !== current) {
      localStorage.setItem(key, JSON.stringify(next));
      channel.postMessage('update');
    }
  };
  if (navigator.locks) await navigator.locks.request(key, write);
  else write();
  render();
}

view.addEventListener('keydown', event => {
  const isReply = event.target.id === 'reply-body';
  if (!isReply && event.target.id !== 'demo-password') return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const content = isReply ? replyText : demoPassword;
  const progress = isReply ? replyProgress : passwordProgress;
  let next;
  if (event.code === 'Backspace') next = Math.max(0, progress - 1);
  else if (/^(Key[A-Z]|Digit[0-9]|Space|Numpad[0-9])$/.test(event.code)) {
    next = Math.min(content.length, progress + 1);
  } else return;
  event.preventDefault();
  event.target.value = content.slice(0, next);
  if (isReply) {
    replyProgress = next;
    view.querySelector('[data-action="change"]').disabled = next !== content.length;
  } else {
    passwordProgress = next;
  }
});

view.addEventListener('input', event => {
  if (event.target.id !== 'mail-search') return;
  mailSearch = event.target.value;
  replyOpen = false;
  replyProgress = 0;
  selectedMail = undefined;
  const { selectionStart, selectionEnd } = event.target;
  render();
  const search = document.querySelector('#mail-search');
  search.focus();
  search.setSelectionRange(selectionStart, selectionEnd);
});

view.addEventListener('click', async event => {
  const control = event.target.closest('button');
  if (!control) return;
  const { action, folder, mail } = control.dataset;
  if (folder || mail) {
    replyOpen = false;
    replyProgress = 0;
    if (folder) {
      mailbox = folder;
      mailSearch = '';
      selectedMail = undefined;
    } else {
      selectedMail = mail;
    }
    render();
    view.querySelector(folder ? `[data-folder="${folder}"]` : `[data-mail="${mail}"]`)?.focus();
    return;
  }
  if (!action) return;
  if (action === 'open-reply') {
    replyOpen = true;
    replyProgress = 0;
    render();
    view.querySelector('#reply-body, #draft-body')?.focus();
    return;
  }
  if (action === 'change' && (!replyOpen || replyProgress !== replyText.length)) return;
  if (action === 'show-signin') {
    messengerScreen = 'signin';
    render();
    view.querySelector('#messenger-title')?.focus();
    return;
  }
  if (action === 'compromise') {
    await commit(state => {
      const prepared = transition(state, 'start', data);
      return transition(prepared, 'compromise', data);
    });
    messengerScreen = 'success';
    render();
    view.querySelector('#messenger-title')?.focus();
    return;
  }
  const phase = readState().currentPhase;
  await commit(state => action === 'reset' ? initialState(data) : transition(state, action, data));
  if (action === 'change' && readState().currentPhase !== phase) {
    replyOpen = false;
    replyProgress = 0;
    mailbox = 'sent';
    selectedMail = 'change';
    mailSearch = '';
    render();
  }
});

window.addEventListener('hashchange', () => {
  messengerScreen = 'expired';
  passwordProgress = 0;
  replyOpen = false;
  replyProgress = 0;
  mailbox = 'inbox';
  mailSearch = '';
  selectedMail = previousRoute === 'supplier-login' && location.hash === '#supplier'
    ? 'confirmation'
    : undefined;
  render();
});
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) render();
});
channel.addEventListener('message', render);
render();
