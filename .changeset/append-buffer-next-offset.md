---
'mp4box': patch
---

`appendBuffer` no longer returns an offset that was already appended while it is inside an `mdat` whose data is discarded (the default `createFile()`). A loader that requests the returned offset used to alternate between two positions forever once the `mdat` spanned more than two buffers; the offset now advances to the end of the data received so far, as it does with `createFile(true)`.
