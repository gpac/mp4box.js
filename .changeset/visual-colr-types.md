---
'mp4box': patch
---

Declare the optional `colr` child on `VisualSampleEntry` so TypeScript callers can access parsed colour information after narrowing a sample entry. Parsing and the existing `hev1.colrs` collection are unchanged.
