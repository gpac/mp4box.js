---
'mp4box': patch
---

Use the decode time in the `tfdt` of every track fragment. Only the first one was used, so the timestamps of all samples after a gap between fragments were too early, and samples of a fragment without `tfdt` started again at 0 when the `moov` already had samples.
