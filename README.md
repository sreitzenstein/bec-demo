# BEC-Vorführung

## Start

Ihr benötigt Node.js ab Version 18. Öffnet im Projektordner ein Terminal und führt diesen Befehl aus:

```bash
npm run dev
```

Öffnet anschließend [die Vorführung im Browser](http://127.0.0.1:4173). Die Demo läuft lokal. Ihr braucht keine weiteren Pakete und keine Internetverbindung.

## Rollen

- **Markus Mustermann** arbeitet bei Falkenwerk. Er erhält die Messenger-Nachricht und spielt die erneute Anmeldung durch.
- **Der Hacker** übernimmt in der Vorführung Markus’ Postfach und antwortet im laufenden Rechnungsverlauf mit einer geänderten Zahlungsreferenz.
- **Mika Brandt** arbeitet in der Nordkai-Buchhaltung. Mika erhält die Nachricht und gibt die Zahlung frei.

## Vorführung

1. **Starten.** Hinter dem Home-Icon **Vorführung starten** wählen. Falls dort noch ein alter Durchlauf zu sehen ist, zuerst **Zurücksetzen** wählen.
2. **Markus spielen.** In **Falkenwerk Mail** die Nachricht **Ihre Messenger-Anmeldung ist abgelaufen** öffnen und **Messenger öffnen** wählen. Auf **Erneut anmelden** klicken, im Passwortfeld tippen und **Anmelden** wählen. Die Bestätigung erscheint direkt im Messenger.
3. **Zum Hacker wechseln.** Den Tab **FW Dashboard** öffnen. Im Sitzungsprotokoll erscheint das vorbereitete Konto. **Postfach öffnen** wählen und in der Falkenwerk-Anmeldemaske auf **Anmelden** klicken.
4. **Auf die Rechnung antworten.** Im Rechnungsverlauf auf **Antworten** klicken und im Textfeld tippen, bis der vorbereitete Text vollständig erscheint. **Senden** wählen. Die Nachricht mit der Referenz `BILLING-FW-67` erscheint unter **Gesendet**.
5. **Mika spielen.** In **Nordkai Mail** die neue Nachricht im Rechnungsverlauf öffnen. Über **Zur Buchhaltung** wechseln, **Zahlungsprüfung starten** und **Zahlung freigeben** wählen. Die Rechnung ist damit abgeschlossen.
6. **Zahlungseingang zeigen.** Zum **FW Dashboard** wechseln. Dort ist der Zahlungseingang über **24.500 €** sichtbar.
