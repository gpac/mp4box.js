---
'mp4box': patch
---

Write a version 1 `emsg` box in the version 1 layout. It was always written as version 0, so the 64-bit `presentation_time` was dropped and written as a `presentation_time_delta` of 0, and the fields came out in the version 0 order.
