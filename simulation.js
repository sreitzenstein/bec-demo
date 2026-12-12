export const phases = {
  INITIAL: 'Bereit',
  INVOICE_PENDING: 'Rechnung offen',
  ACCOUNT_COMPROMISED_MOCK: 'Konto als kompromittiert markiert',
  BEC_EVENT_SIMULATED: 'Zahlungsänderung eingegangen',
  PAYMENT_REVIEW: 'Zahlung in Prüfung',
  PAYMENT_SIMULATED: 'Zahlung gebucht',
};

export function initialState(data) {
  const { companies, users, mails, invoices } = structuredClone(data);
  return { currentPhase: 'INITIAL', companies, users, mails, invoices, transactions: [], events: [] };
}

const actions = {
  start: ['INITIAL', 'INVOICE_PENDING', 'Vorführung', 'Rechnung FW-2026-041 ist offen.'],
  compromise: ['INVOICE_PENDING', 'ACCOUNT_COMPROMISED_MOCK', 'Lieferant', 'Lieferantenkonto übernommen.'],
  change: ['ACCOUNT_COMPROMISED_MOCK', 'BEC_EVENT_SIMULATED', 'Vorfallansicht', 'Geänderte Zahlungsreferenz im Rechnungsverlauf gesendet.'],
  review: ['BEC_EVENT_SIMULATED', 'PAYMENT_REVIEW', 'Buchhaltung', 'Geänderte Zahlungsreferenz zur Prüfung vorgelegt.'],
  pay: ['PAYMENT_REVIEW', 'PAYMENT_SIMULATED', 'Buchhaltung', 'Zahlung gebucht.'],
};

export function eventDescription(action, accountReference) {
  if (action === 'pay') return `Zahlung an ${accountReference} gebucht.`;
  return Object.hasOwn(actions, action) ? actions[action][3] : '';
}

export function transition(state, action, data, timestamp = new Date().toISOString()) {
  const rule = Object.hasOwn(actions, action) ? actions[action] : null;
  if (!rule || state.currentPhase !== rule[0]) return state;

  const [previousState, nextState, actor] = rule;
  const next = structuredClone(state);
  const invoice = next.invoices[0];
  if (action === 'compromise') next.users[0].simulatedAccountStatus = 'Kompromittiert';
  if (action === 'change') {
    invoice.currentAccountReference = data.paymentChange.accountReference;
    next.mails.push({ ...data.paymentChange.mail, timestamp });
  }
  if (action === 'review') invoice.status = 'In Prüfung';
  if (action === 'pay') {
    invoice.status = 'Abgeschlossen';
    next.transactions.push({
      id: 'DEMO-TX-01', invoiceId: invoice.id, amount: invoice.amount,
      accountReference: invoice.currentAccountReference, status: 'Gebucht', timestamp,
    });
  }
  next.events.push({ id: next.events.length + 1, timestamp, actor, eventType: action, description: eventDescription(action, invoice.currentAccountReference), previousState, nextState });
  next.currentPhase = nextState;
  return next;
}
