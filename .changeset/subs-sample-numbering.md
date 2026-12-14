---
'mp4box': patch
---

Attach `subs` sub-sample information to the samples it describes. In the sample table the entries landed one sample late and only the first one was ever used unless the track had sync samples, and in track fragments they were counted from the last sample of the fragment. Both paths could throw a `TypeError` on valid files.
