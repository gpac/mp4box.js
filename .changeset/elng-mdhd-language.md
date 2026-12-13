---
'mp4box': patch
---

Read and write the `elng` language as a null-terminated string, and write the `addTrack()` language into `mdhd`. The terminator was kept in `extended_language` (`getInfo()` reported `"en-US\u0000"`) and left out when writing. `addTrack()` wrote the `mdhd` language as 0, which is not a valid code, and set `elng` to `fr-FR` when no language was given; both now default to `und`, and a three-letter ISO 639-2/T code is also written to `mdhd`.
