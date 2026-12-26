# Wortlaut

Text wird Stimme, direkt im Browser: https://v576py69jz-tech.github.io/wortlaut/

- **Fertige Stimmen:** fünf Frauen, fünf Männer, 44,1 kHz, 31 Sprachen
- **Mehrere Stimmen in einem Text:** `Anna: Hallo!` gibt der Zeile eine eigene Stimme
- **Eigene Stimme klonen:** 15 Sekunden Aufnahme genügen
- **Feineinstellung:** Tempo, Pausen, Qualität, Ausdruck, Sprache, Aussprache
- **Aufnahmen** bleiben gespeichert und lassen sich als MP3 oder WAV sichern

Es gibt keinen Server und kein Konto. Texte, Stimmen und Aufnahmen bleiben im Browser. Nur die Sprachmodelle werden beim ersten Mal von Hugging Face geladen und danach auf dem Gerät aufbewahrt.

## Im Text schreiben

| Schreibweise | Wirkung |
| --- | --- |
| `Anna: Hallo!` | eigene Rolle, sobald mindestens zwei Zeilen so aussehen |
| `[Pause 2]` | zwei Sekunden Pause |
| `[lacht]` `[seufzt]` `[atmet]` | nur bei fertigen Stimmen |

Zahlen, Datum, Uhrzeit, Geld, Einheiten, Abkürzungen und Bibelstellen werden im Deutschen ausgeschrieben.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `app.js`, `stil.css`, `index.html` | Oberfläche |
| `teile/` | Abspielen, Speichern, Mikrofon, Steuerung der Rechenarbeiter |
| `motor/` | Textaufbereitung, Klang, Laden der Modelle, beide Sprachmodelle |
| `fremd/` | ONNX Runtime Web, PDF.js und lamejs |
| `tests/` | `npm test` prüft Text, Klang und die Rollenerkennung, `tests/hoerprobe.html` prüft die Sprache mit einer Spracherkennung |

Vor jedem Hochladen `node werkzeug/stand.mjs` ausführen, damit alle Geräte die neue Fassung holen.

## Verantwortung

Klone nur deine eigene Stimme oder die einer Person, die es dir ausdrücklich erlaubt hat. Gib künstliche Aufnahmen nicht als echt aus. MP3-Dateien tragen deshalb einen Hinweis in den Dateiangaben. Fremde Bestandteile stehen in [LIZENZEN.md](LIZENZEN.md).
