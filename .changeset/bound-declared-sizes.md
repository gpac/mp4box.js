---
'mp4box': patch
---

Bound the counts, sizes and nesting that a file declares, so a few crafted bytes can no longer exhaust memory or the stack during `appendBuffer` (#599). `stsz` and `trun` are rejected when they declare more entries than they hold, and samples declared without an entry of their own (a constant-size `stsz`, a `trun` with no per-sample fields) are limited per file by the new `maxImplicitSamples` parse option (default 4194304). Boxes nested more than 100 levels deep are rejected, an item's buffer grows with the data that arrives instead of reserving the size its `iloc` extents declare, an `esds` descriptor longer than its box is rejected before it is allocated, and `VTTin4Parser.parseSample` returns on a sample that ends in something that is not a box instead of looping forever.
