---
'mp4box': patch
---

`DataStream.readStruct` no longer treats a field value of `0` or an empty string as a failed read. Such structs previously returned `undefined` and reset the stream position.
