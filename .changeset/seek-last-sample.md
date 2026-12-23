---
'mp4box': patch
---

Seek to the last sample for times at or after its composition time when `useRap` is `false`. The search only picked a sample when a later one followed, so seeking to the end of a track went back to its first sample.
