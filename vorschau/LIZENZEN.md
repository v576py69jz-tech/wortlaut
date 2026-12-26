# Lizenzen der verwendeten Bestandteile

## Sprachmodelle (werden beim ersten Gebrauch geladen, liegen nicht in diesem Repository)

**Qwen3-TTS 0.6B Base** vom Qwen-Team (Alibaba Cloud), Lizenz Apache 2.0. Das voreingestellte Sprachmodell. Verwendet wird die auf 7 Bit verkleinerte (veränderte) Fassung von fusorlabs.
https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base
https://huggingface.co/fusorlabs/qwen3-tts-12hz-0.6b-base-web

**Supertonic 3** von Supertone Inc., Lizenz BigScience OpenRAIL-M. Spricht im leichten Modell, dazu gemeinsame Zeilen („Alle“) und Sprachen, die Qwen nicht kann.
Verwendet werden verkleinerte (veränderte) Fassungen von soniqo und thuongvv, als Ausweg das Original.
Die Nutzungsbeschränkungen aus Anhang A der Lizenz gelten auch hier. Unter anderem nicht erlaubt: jemanden ohne Einwilligung nachahmen, künstlich Erzeugtes als echt ausgeben, Desinformation, Betrug, Belästigung.
https://huggingface.co/supertone-oss-archive/supertonic-3
https://huggingface.co/soniqo/Supertonic-3-ONNX-INT8
https://huggingface.co/thuongvv/Supertonic-3-ONNX-Web
https://huggingface.co/thuongvv/Supertonic-3-Vocoder-ONNX-W8

**Pocket TTS** von Kyutai, Lizenz CC BY 4.0. Für geklonte Stimmen im leichten Modell, deutsches Paket, als ONNX exportiert von KevinAHM (Code Apache 2.0). Nicht erlaubt: Stimmen ohne ausdrückliche Einwilligung klonen, täuschen, Betrug.
https://huggingface.co/kyutai/pocket-tts
https://huggingface.co/KevinAHM/pocket-tts-onnx

## Vorbilder für die fertigen Stimmen

**LibriVox**, gemeinfrei (Public Domain). Freiwillige haben die Hörbücher eingelesen, gespeichert sind sie beim Internet Archive. Wortlaut lädt daraus Stellen von etwa fünf Sekunden und mischt für jede Stimme mindestens zwei Menschen. Keine Stimme soll jemand Bestimmtes nachahmen. Alle Bücher und Dateien stehen in `motor/quellen.js`.
https://librivox.org/pages/public-domain/
https://archive.org/details/librivoxaudio

## Programme

**qwen3-tts-wasm** und **fusor-ai**, Lizenz MIT. Der Rechenkern, der Qwen3-TTS im Browser ausführt, wird beim ersten Gebrauch von Hugging Face geladen und per Prüfsumme kontrolliert. Danach stellt Wortlaut eine einzige Zahl darin um: Platz für 40 statt 164 Sekunden am Stück, das spart 350 MB Arbeitsspeicher. Drei Dateien daraus liegen unverändert in `fremd/qwen/`, dort steht auch der Lizenztext.
https://github.com/fusor-rs/qwen3-tts-wasm
https://github.com/fusor-rs/fusor-ai

**ONNX Runtime Web 1.24.3**, Copyright Microsoft Corporation, MIT. `fremd/ort/`, eine Stelle angepasst: Reicht der Speicher auf iPhone oder iPad nicht für die volle Reservierung, wird eine kleinere versucht (`ort-wasm-simd-threaded.mjs`).
**PDF.js 5.4.530**, Copyright Mozilla Foundation, Apache 2.0, unverändert. `fremd/pdf/`, wird erst beim Öffnen eines PDFs geladen.
**lamejs**, Lizenz LGPL 3.0, https://github.com/zhuker/lamejs. `fremd/lame.min.js`

## Schriften

**Jost** und **Inter**, SIL Open Font License 1.1. Texte in `schrift/OFL-Jost.txt` und `schrift/OFL-Inter.txt`, auf lateinische Zeichen gekürzt.
