---
'mp4box': patch
---

Respect the offset and length of typed array views. Writing a `subarray()` through `DataStream`, segmenting samples added with `addSample()` from a part of a larger buffer (or a Node.js `Buffer`), and the text sample parsers all used the start of the underlying buffer, or the whole of it, instead of the bytes of the view.
