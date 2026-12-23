---
'mp4box': patch
---

Read the version and flags of the `itai`, `taic`, `cmin` and `cmex` item properties. They were taken as the first field, which shifted all the others by 4 bytes, and the fields of `cmin` and `cmex` that depend on the flags were never read.
