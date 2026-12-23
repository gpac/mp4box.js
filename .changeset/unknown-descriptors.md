---
'mp4box': patch
---

Read MPEG-4 descriptors of an unknown type with their own tag and size. The size was taken as the tag and the rest of the `esds` as the data, so the tag was wrong and all descriptors after an unknown one were lost. Invalid data after the last descriptor is ignored instead of failing the whole `esds`.
