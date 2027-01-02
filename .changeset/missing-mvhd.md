---
'mp4box': patch
---

Call `onError` instead of throwing from `appendBuffer()` when a `moov` box has no `mvhd`, and report files without an `ftyp` box through `onReady`.
