---
'mp4box': patch
---

Read only the ICC profile from `colr` boxes of type `rICC` and `prof`. The box header was counted as part of the profile, so `ICC_profile` ended with 8 bytes of whatever follows the box, and parsing threw when nothing did.
