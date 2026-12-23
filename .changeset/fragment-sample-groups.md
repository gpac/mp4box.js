---
'mp4box': patch
---

Resolve sample groups of track fragments to the right description. Every index into the descriptions of the fragment (`0x10001` and up) gave the first one, and indices into the descriptions of the track were looked up in those of the fragment when it had any. This affects, for example, the `seig` key of encrypted samples.
