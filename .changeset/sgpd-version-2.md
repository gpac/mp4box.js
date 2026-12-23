---
'mp4box': patch
---

Read and write version 2 `sgpd` boxes with their `default_length` and entry sizes. The `default_length` was taken for `default_group_description_index` and the entries were misread or dropped. Files with a version 2 `sgpd` and no matching `sbgp` no longer throw `Cannot read properties of undefined (reading 'entries')` in `appendBuffer`; their samples now get the default group.
