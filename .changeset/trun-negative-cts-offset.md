---
'mp4box': patch
---

Write a version 1 `trun` box when a fragment has a negative composition time offset. It was always written as version 0, where the offset is unsigned, so a sample presented before it is decoded was read back with a composition time about 2^32 too large.
