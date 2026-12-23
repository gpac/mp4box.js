---
'mp4box': patch
---

Seek to the last sample when the time falls within it. `seek(time)` without `useRap` returned the start of the track, so the last frame of a file could not be reached.
