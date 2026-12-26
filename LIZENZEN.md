# Lizenzen der verwendeten Bestandteile

## Sprachmodelle (werden beim ersten Gebrauch geladen, liegen nicht in diesem Repository)

**Supertonic 3** von Supertone Inc., Lizenz BigScience OpenRAIL-M. Für die fertigen Stimmen.
Verwendet werden verkleinerte (veränderte) Fassungen von soniqo und thuongvv, als Ausweg das Original.
Die Nutzungsbeschränkungen aus Anhang A der Lizenz gelten auch hier. Unter anderem nicht erlaubt: jemanden ohne Einwilligung nachahmen, künstlich Erzeugtes als echt ausgeben, Desinformation, Betrug, Belästigung.
https://huggingface.co/supertone-oss-archive/supertonic-3
https://huggingface.co/soniqo/Supertonic-3-ONNX-INT8
https://huggingface.co/thuongvv/Supertonic-3-ONNX-Web
https://huggingface.co/thuongvv/Supertonic-3-Vocoder-ONNX-W8

**Pocket TTS** von Kyutai, Lizenz CC BY 4.0. Für eigene Stimmen, deutsches Paket, als ONNX exportiert von KevinAHM (Code Apache 2.0). Nicht erlaubt: Stimmen ohne ausdrückliche Einwilligung klonen, täuschen, Betrug.
https://huggingface.co/kyutai/pocket-tts
https://huggingface.co/KevinAHM/pocket-tts-onnx

## Programme

**ONNX Runtime Web 1.24.3**, Copyright Microsoft Corporation, MIT. `fremd/ort/`, eine Stelle angepasst: Reicht der Speicher auf iPhone oder iPad nicht für die volle Reservierung, wird eine kleinere versucht (`ort-wasm-simd-threaded.mjs`).
**PDF.js 5.4.530**, Copyright Mozilla Foundation, Apache 2.0, unverändert. `fremd/pdf/`, wird erst beim Öffnen eines PDFs geladen.
**lamejs**, Lizenz LGPL 3.0, https://github.com/zhuker/lamejs. `fremd/lame.min.js`

## Schriften

**Jost** und **Inter**, SIL Open Font License 1.1. Texte in `schrift/OFL-Jost.txt` und `schrift/OFL-Inter.txt`, auf lateinische Zeichen gekürzt.
