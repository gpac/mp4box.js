---
'mp4box': patch
---

Write an `elst` box as version 1 when a `media_time` does not fit in the signed 32-bit field of version 0. Values from 2^31 to 2^32 - 1 were written as version 0 and read back as negative numbers, so 2^32 - 1 became -1, an empty edit.
