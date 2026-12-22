---
'mp4box': patch
---

Read the version and flags of the `cmin`, `cmex`, `taic` and `itai` boxes, which were read as the first field and shifted the others. Do not append the first 8 bytes of the next box to `ICC_profile` in `colr`.
