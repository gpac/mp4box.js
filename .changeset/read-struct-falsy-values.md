---
'mp4box': patch
---

Read structs that contain a 0 or an empty string. `DataStream.readStruct()` took these values for a failed read and returned `undefined`, and arrays of such values were cut short. An array whose length field is 0 is now empty instead of taking the rest of the stream, and arrays without a length (`'*'`) no longer ask for more elements than the stream holds.
