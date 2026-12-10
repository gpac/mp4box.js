---
'mp4box': patch
---

Read the FLAC sample rate from the STREAMINFO block in `dfLa`, so 96 kHz and other rates above 65535 Hz are reported correctly. `dfLa` parsing now stops after the block that has the last-metadata-block flag, instead of reading past the end of the box.
