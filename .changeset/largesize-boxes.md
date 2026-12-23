---
'mp4box': patch
---

Handle boxes with a 64-bit size correctly. The size of a `uuid` box is now read and written before its extended type, as ISO/IEC 14496-12 orders them, and writing a container box, `stsd` or `dref` that was read with a 64-bit size no longer puts its size in the upper half of the field.
