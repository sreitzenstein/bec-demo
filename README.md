# BEC-Simulation

Lokale Hochschuldemo für Invoice Fraud in einer bestehenden Geschäftsbeziehung. Benötigt Node.js ab Version 18 und einen aktuellen Browser. Internetzugang und Paketinstallation entfallen.

```bash
npm run dev
```

[Demo auf Port 4173 öffnen](http://127.0.0.1:4173). Der Server lauscht auf der Loopback-Adresse. Die Adressleiste innerhalb der Demo zeigt Adressangaben, die innerhalb der Demo als Text angezeigt werden.

## Vorführung

1. Über das **Home-Icon** die Vorführung starten.
2. Im **Falkenwerk Mail** die Nachricht **Ihre Messenger-Anmeldung ist abgelaufen** öffnen und **Messenger öffnen** wählen. Die Browserleiste zeigt `https://messnger/login`. **Erneut anmelden** öffnet die Ansicht mit festen Platzhaltern für E-Mail und Passwort. **Anmelden** zeigt die Bestätigung direkt im Messenger-Fenster. Danach zum **FW Dashboard** wechseln.
3. Im **FW Dashboard** **Postfach öffnen** wählen und in der lokalen Anmeldemaske bei **Falkenwerk Mail** anmelden. In der Rechnungskorrespondenz **Antworten** wählen. Durch Tippen erscheint der vorbereitete Text. Anschließend **Senden** wählen. Die Nachricht erscheint unter **Gesendet**.
4. Im **Nordkai Mail** die neue Nachricht im Rechnungsverlauf öffnen. Anschließend in die **Buchhaltung** wechseln und die Zahlungsprüfung starten.
5. Die Zahlung an `BILLING-FW-67` freigeben. Das **FW Dashboard** zeigt den Zahlungseingang von 24.500 EUR.

**In neuem Tab öffnen** öffnet die aktuelle Ansicht in einem echten Browser-Tab. Ansichten im selben Browserprofil und unter derselben lokalen Adresse teilen den Zustand. Ein Reset setzt Rechnung, Postfächer, Transaktionen und Ereignisprotokoll zurück.

## Aufbau

- `scenario.json` enthält die fiktiven Unternehmen, Nutzer, Geschäftskorrespondenz, Rechnung und die vorbereitete Änderung.
- `simulation.js` verwaltet die Zustandsübergänge und erzeugt Transaktionen sowie chronologische Ereignisse.
- `app.js` rendert die fünf Ansichten. LocalStorage speichert den Zustand. BroadcastChannel und Storage-Ereignisse aktualisieren weitere Tabs. Web Locks serialisieren Änderungen in unterstützten Browsern.
- `server.js` liefert die fünf Anwendungsdateien lokal aus. Die vorhandenen Altseiten sind vom Server ausgenommen.

Die Demo veranschaulicht einen vorbereiteten Kontovorfall. Alle Nachrichten, Konto-IDs und Zahlungen sind fiktiv.
