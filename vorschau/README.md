# Wortlaut

Text wird Stimme, direkt im Browser: https://v576py69jz-tech.github.io/wortlaut/

- **Qwen3-TTS als Sprachmodell**, komplett im Browser. Für schwächere Geräte gibt es ein leichtes Modell zur Wahl.
- **44 fertige Stimmen:** 14 Hörbuchstimmen, dazu Frauen, Männer, Kinder und Figuren. Mit Qwen entstehen sie aus echten Hörbuchaufnahmen
- **Mehrere Stimmen in einem Text:** `Anna: Hallo!` gibt der Zeile eine eigene Stimme
- **Eigene Stimmen klonen:** aufnehmen, Datei wählen oder Link zu einer Audiodatei, 15 Sekunden genügen
- **Eigene Stimmen bauen:** beschreiben („ältere Frau, warm und ruhig“) oder von Hand mischen
- **Ganze Stücke:** PDF, Word oder Text laden. Wortlaut erkennt Szenen, Rollen und Regie, zeigt je Rolle ein Stimmbild, besetzt alle Stimmen und vertont das Stück. Sichern als MP3, auch jede Szene einzeln. Die eigene Rolle lässt sich zum Üben stumm schalten.
- **Zwei Modi beim Sprechen und in Stücken:** Auto entscheidet alles selbst. Erweitert ist das Studio dazu:
  - jeder Satz einzeln: 15 Stimmungen, mehrere Fassungen, Tempo, Höhe, Lautstärke, Pause, andere Stimme
  - Mischpult für Stimmen: bis zu vier mischen, dazu Körpergröße, Hauch, Rauheit, Zittern, Klang und Raum
  - Regiebuch für Stücke: Zeilen und Szenen einfügen, verschieben, umbenennen, Tondateien für Geräusche und Musik, Rückgängig
  - Aufnahmen bearbeiten: Stellen herausschneiden, entrauschen, Klang, Lautheit, Vergleich mit vorher
  - Ausgabe als MP3 (128 bis 320 kbit/s), WAV, Untertitel (SRT, VTT), Text mit Zeiten und einzelne Abschnitte
- **Einstellungen (Zahnrad):** sechs Farbwelten, hell oder dunkel, Sprachmodell in drei Stufen nach Aufwand, Speicher und Sicherung
- **Umziehen:** Stimmen, Stücke und Aufnahmen in eine Datei sichern und auf einem anderen Gerät einlesen
- **Aufnahmen** bleiben gespeichert und lassen sich als MP3 (192 kbit/s) oder WAV sichern

Es gibt keinen Server und kein Konto. Texte, Stimmen und Aufnahmen bleiben im Browser. Nur die Sprachmodelle werden beim ersten Mal von Hugging Face geladen und danach auf dem Gerät aufbewahrt.

## Die Sprachmodelle

| | Qwen3-TTS (voreingestellt) | Leicht |
| --- | --- | --- |
| Modell | Qwen3-TTS 0.6B Base | Supertonic 3, für geklonte Stimmen Pocket TTS |
| Einmal laden | 1,07 GB | 109 MB, für geklonte Stimmen 165 MB |
| Sprachen | Deutsch, Englisch, Französisch, Spanisch, Italienisch, Portugiesisch, Russisch, Japanisch, Koreanisch | 31, geklonte Stimmen nur Deutsch |
| Gerät | eher neu, mit genug Speicher | fast jedes |

Qwen ahmt immer ein kurzes Vorbild nach. Bei geklonten Stimmen ist das die eigene Aufnahme. Bei fertigen und gebauten Stimmen entsteht es aus kurzen Stellen gemeinfreier Hörbücher von LibriVox: Jede Stimme mischt mindestens zwei Menschen, oft mit anderer Höhe oder Körpergröße, damit jemand Neues entsteht. Die Rezepte stehen in `motor/stimmen.js`, die Fundstellen in `motor/quellen.js`. Nach dem ersten Sprechen lädt Wortlaut nebenbei auch die übrigen Vorbilder (zusammen etwa 5 MB), dann geht alles ohne Internet. Stimmung, Tempo, Höhe und Klang kommen hinterher auf den Ton. Umschalten geht unter Aufnahmen, „Sprachmodell und Speicher“.

## Im Text schreiben

| Schreibweise | Wirkung |
| --- | --- |
| `Anna: Hallo!` | eigene Rolle, sobald mindestens zwei Zeilen so aussehen |
| `[Pause 2]` | zwei Sekunden Pause |
| `[flüsternd]` `[laut]` `[langsam]` `[wütend]` | so geht es ab hier weiter, `(flüsternd)` in Dialogen genauso |
| `[lacht]` `[seufzt]` `[atmet]` | Qwen sagt „Haha“ und „Hach“, im leichten Modell sind es echte Laute (nur fertige Stimmen) |

Zahlen, Datum, Uhrzeit, Geld, Einheiten, Abkürzungen und Bibelstellen werden im Deutschen ausgeschrieben.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `app.js`, `stil.css`, `index.html` | Start, Menü, Gestaltung |
| `teile/` | die Seiten, Abspielen, Speichern, Mikrofon, Steuerung der Rechenarbeiter |
| `motor/` | Text, Dokumente, Rollen, Klang, Stimmen, die Sprachmodelle |
| `fremd/` | ONNX Runtime Web, Helfer für Qwen, PDF.js und lamejs |
| `tests/` | `npm test` prüft Text, Klang, Rollenerkennung und die Studiofunktionen, `tests/hoerprobe.html` prüft die Sprache mit einer Spracherkennung und misst den Arbeitsspeicher von Qwen, `tests/kern.html` liest den Rechenkern |

Vor jedem Hochladen `node werkzeug/stand.mjs` ausführen, damit alle Geräte die neue Fassung holen.

## Verantwortung

Klone nur deine eigene Stimme oder die einer Person, die es dir ausdrücklich erlaubt hat. Gib künstliche Aufnahmen nicht als echt aus. MP3-Dateien tragen deshalb einen Hinweis in den Dateiangaben. Fremde Bestandteile stehen in [LIZENZEN.md](LIZENZEN.md).
