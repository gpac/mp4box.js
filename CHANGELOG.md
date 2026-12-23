# mp4box

## 2.7.0

### Minor Changes

- [#595](https://github.com/gpac/mp4box.js/pull/595) [`e176887`](https://github.com/gpac/mp4box.js/commit/e1768874ec41cf585a67ef2147fcc46a0f46ff25) Thanks [@dukesook](https://github.com/dukesook)! - Add cpat (ComponentPatternDefinitionBox) box parser

### Patch Changes

- [#598](https://github.com/gpac/mp4box.js/pull/598) [`550c33b`](https://github.com/gpac/mp4box.js/commit/550c33b620a3821211b7f59fa0f491ece580d1a4) Thanks [@clean99](https://github.com/clean99)! - Report E-AC3 channel counts from the first independent substream's `dec3` configuration, including its dependent channels, instead of the sample entry's container field.

- [#596](https://github.com/gpac/mp4box.js/pull/596) [`6aa642b`](https://github.com/gpac/mp4box.js/commit/6aa642bfe61ef3f4753bd21f440548e4d811cde1) Thanks [@kevincommits](https://github.com/kevincommits)! - Write a version 1 `emsg` box in the version 1 layout. It was always written as version 0, so the 64-bit `presentation_time` was dropped and written as a `presentation_time_delta` of 0, and the fields came out in the version 0 order.

- [#601](https://github.com/gpac/mp4box.js/pull/601) [`f8f04cf`](https://github.com/gpac/mp4box.js/commit/f8f04cf5f2828a00bf8535e669d205681ec1a1bb) Thanks [@bardrop](https://github.com/bardrop)! - Read the FLAC sample rate from the STREAMINFO block in `dfLa`, so 96 kHz and other rates above 65535 Hz are reported correctly. `dfLa` parsing now stops after the block that has the last-metadata-block flag, instead of reading past the end of the box.

- [#589](https://github.com/gpac/mp4box.js/pull/589) [`1624d2c`](https://github.com/gpac/mp4box.js/commit/1624d2c43888de2bbc4e83c28a140a419ee07ac1) Thanks [@zzoraemon043](https://github.com/zzoraemon043)! - Read and write the `mvhd` and `tkhd` volume as 8.8 fixed point. Fractional volumes were truncated (0.5 became 0), `print()` shifted the value a second time so full volume showed as 0, and `init()` set `mvhd.volume` to `0x0100`, which was then written as `0x0100 << 8` and came out as 0 in new audio files.

- [#587](https://github.com/gpac/mp4box.js/pull/587) [`9a8402a`](https://github.com/gpac/mp4box.js/commit/9a8402a0970153583ea0751894a4198921a981b2) Thanks [@zzoraemon043](https://github.com/zzoraemon043)! - Read `numTemporalLayers` in `hvcC` and `lhvC` from all three of its bits. It was masked with `0xd`, so 2, 4 and 6 layers were read as 0 and 3, 5 and 7 as 1, and a rewritten `hvcC` kept the wrong value.

- [#585](https://github.com/gpac/mp4box.js/pull/585) [`9500d91`](https://github.com/gpac/mp4box.js/commit/9500d918cd9ff4b559d347b5425e0f65643b5c63) Thanks [@bardrop](https://github.com/bardrop)! - Write the 4 reserved bits before `min_spatial_segmentation_idc` in `hvcC` as `1111`, as ISO/IEC 14496-15 requires.

- [#593](https://github.com/gpac/mp4box.js/pull/593) [`0beba87`](https://github.com/gpac/mp4box.js/commit/0beba87624d44679687667a83ceb91eb37e7f70a) Thanks [@zzoraemon043](https://github.com/zzoraemon043)! - Write the object type indication of `mp4a` and `mp4v` codec strings in uppercase hexadecimal, as MP4Box does. MP3 in MP4 was reported as `mp4a.6b`, which Chromium's `canPlayType()` does not recognize; it is now `mp4a.6B`.

- [#597](https://github.com/gpac/mp4box.js/pull/597) [`71cba2d`](https://github.com/gpac/mp4box.js/commit/71cba2d54dd7eeea18a49717e5cf9f4b52a4aed8) Thanks [@clean99](https://github.com/clean99)! - Declare the optional `colr` child on `VisualSampleEntry` so TypeScript callers can access parsed colour information after narrowing a sample entry. Parsing and the existing `hev1.colrs` collection are unchanged.

- [#590](https://github.com/gpac/mp4box.js/pull/590) [`8d187c2`](https://github.com/gpac/mp4box.js/commit/8d187c2dfd66dc4f240d8a10bd60058e1e271087) Thanks [@zzoraemon043](https://github.com/zzoraemon043)! - Build the constraint bytes of the VVC codec string in the bit order stored in `vvcC`. When `gci_present_flag` was set, two bits of each byte were taken from the wrong place and the last two bits were dropped, so the string did not match the stream.

## 2.6.0

### Minor Changes

- [#578](https://github.com/gpac/mp4box.js/pull/578) [`3cbd165`](https://github.com/gpac/mp4box.js/commit/3cbd16535961d8d771d3374584c844660bad3241) Thanks [@paulhiggs](https://github.com/paulhiggs)! - Include support for HDR Vivid configuration information signalled in a `cuvv` box.

### Patch Changes

- [#579](https://github.com/gpac/mp4box.js/pull/579) [`ede6895`](https://github.com/gpac/mp4box.js/commit/ede6895803207f13bcbfcd6108d3e85bca00dfef) Thanks [@y-guyon](https://github.com/y-guyon)! - Fix `cclv` box syntax to skip two reserved bits before `ccv_primaries_present_flag` and two reserved bits after `ccv_avg_luminance_value_present_flag` per the ISOBMFF 9th Edition draft

- [#583](https://github.com/gpac/mp4box.js/pull/583) [`0ae4c11`](https://github.com/gpac/mp4box.js/commit/0ae4c110b19fb2950037d60124f63d0435b70329) Thanks [@zzoraemon043](https://github.com/zzoraemon043)! - Fix `seek` on fragmented files: samples from `moof` boxes now start with `alreadyRead` set to 0, so the seek offset is no longer `NaN`

- [#576](https://github.com/gpac/mp4box.js/pull/576) [`9c20189`](https://github.com/gpac/mp4box.js/commit/9c201899cd9e47c8b7f96cf5342a92e64a5f4261) Thanks [@wleeaf](https://github.com/wleeaf)! - Include the object type indication, and the profile and level for MPEG-4 Visual, in `mp4v` codec strings

- [#580](https://github.com/gpac/mp4box.js/pull/580) [`d91bce4`](https://github.com/gpac/mp4box.js/commit/d91bce451d5a1e12d97229fc7834bbca4ac26cd6) Thanks [@y-guyon](https://github.com/y-guyon)! - Make `ndwt` an `ItemFullProperty` box (`FullBox`) per the HEIF 4th Edition draft, while still parsing only its body when inlined in `mini`

- [#582](https://github.com/gpac/mp4box.js/pull/582) [`8b24318`](https://github.com/gpac/mp4box.js/commit/8b243183ceee526393ec9fe8584349f63cade95c) Thanks [@bardrop](https://github.com/bardrop)! - Stop parsing `sgpd` entries of an unknown grouping type when the box gives no entry size (version 0 or 2). Before, each such entry read 0 bytes, so a large `entry_count` looped until the heap ran out.

- [#575](https://github.com/gpac/mp4box.js/pull/575) [`ed5d557`](https://github.com/gpac/mp4box.js/commit/ed5d557e05fe1982fbd776d98cd16f930f8b6377) Thanks [@wleeaf](https://github.com/wleeaf)! - Include the chroma subsampling, colour and range fields in `vp08`/`vp09` codec strings when they differ from the defaults that a shorter codec string implies

## 2.5.0

### Minor Changes

- [#474](https://github.com/gpac/mp4box.js/pull/474) [`38ef7ec`](https://github.com/gpac/mp4box.js/commit/38ef7ecf65e09cbcd0265f70d044317e14603963) Thanks [@paulhiggs](https://github.com/paulhiggs)! - Add AVS3 video and audio support: `av3c` and `dca3` configuration box parsing, `avs3`, `av3a` and `a3as` sample entries with codec string derivation, and `isByteAligned()`, `skipBits()` and `readUE()` bit-level reading to `DataStream`

- [#568](https://github.com/gpac/mp4box.js/pull/568) [`d570daa`](https://github.com/gpac/mp4box.js/commit/d570daa2d209fe457dec0f38fe6f35abf036e955) Thanks [@jamrial](https://github.com/jamrial)! - Add Dolby TrueHD `mlpa` sample entry and `dmlp` configuration box

- [#513](https://github.com/gpac/mp4box.js/pull/513) [`fcbe405`](https://github.com/gpac/mp4box.js/commit/fcbe405dfb5b67e087c203f007c4e46d934588a0) Thanks [@y-guyon](https://github.com/y-guyon)! - Support ISO/IEC 23008-12 AMD2 (low-overhead image file format) boxes: add `mini`, `cclv`, `amve`, `ndwt` and `reve` box parsing, support the `pixi` syntax for `flags` = 1, and add bit-level reading to `DataStream`

- [#573](https://github.com/gpac/mp4box.js/pull/573) [`7e254e3`](https://github.com/gpac/mp4box.js/commit/7e254e304953f4d1f93f4f6cb4c58b239d490f6a) Thanks [@musatoktas](https://github.com/musatoktas)! - Box types are no longer reported as invalid in QuickTime files, where any 32-bit value is allowed. The new `allowInvalidBoxTypes` option of `createFile` and `ISOFile` logs a warning for an invalid box type and continues parsing, instead of aborting

- [#567](https://github.com/gpac/mp4box.js/pull/567) [`38c2ac5`](https://github.com/gpac/mp4box.js/commit/38c2ac5d36d444f5eb2f5a7f0305fca7327b77e8) Thanks [@dukesook](https://github.com/dukesook)! - The uuid boxes now display the extended_type, even if the box is already registered

- [#565](https://github.com/gpac/mp4box.js/pull/565) [`9925057`](https://github.com/gpac/mp4box.js/commit/992505793e5a4aa5d513ec85e0cd7939535674a7) Thanks [@dukesook](https://github.com/dukesook)! - Read altt item property

### Patch Changes

- [`9b5bb9d`](https://github.com/gpac/mp4box.js/commit/9b5bb9dedc235c12066cfb8ac8ce22374285b6d3) Thanks [@DenizUgur](https://github.com/DenizUgur)! - Clarify the `discardMdatData` warnings emitted by `setSegmentOptions` and `setExtractionOptions`: samples are still segmented/extracted when their data is appended after `start()`

- [#572](https://github.com/gpac/mp4box.js/pull/572) [`213ac8d`](https://github.com/gpac/mp4box.js/commit/213ac8d951020c7d5324cb56981456b0ad4037f7) Thanks [@zzoraemon043](https://github.com/zzoraemon043)! - Fix `seek()` throwing when the movie contains a track without samples

- [#571](https://github.com/gpac/mp4box.js/pull/571) [`55e5bce`](https://github.com/gpac/mp4box.js/commit/55e5bce07978e74b828e744eb3683be74b72d985) Thanks [@rbouqueau](https://github.com/rbouqueau)! - fix short tkhd atom range error

- [#570](https://github.com/gpac/mp4box.js/pull/570) [`a9302b2`](https://github.com/gpac/mp4box.js/commit/a9302b278d439fdd6a102da6d5d20ad140ce4766) Thanks [@danilobassi8](https://github.com/danilobassi8)! - Honour the data_offset of every trun in a track fragment, and resolve the base data offset of non-first trafs per ISO/IEC 14496-12 when no base is declared

## 2.4.1

### Patch Changes

- [`bbf55fe`](https://github.com/gpac/mp4box.js/commit/bbf55fe2958bba4f118eb5f45b064a9ca38453df) Thanks [@DenizUgur](https://github.com/DenizUgur)! - Fix import paths and add a test to verify the tarball is installable.

  Release [v2.4.0](https://github.com/gpac/mp4box.js/releases/tag/v2.4.0) upgraded `tsdown`, which apparently changed the output extensions from `.js` to `.mjs` and from `.d.ts` to `.d.mts`. This made the package uninstallable because the import paths were not updated. This patch fixes those import paths and adds a test to verify that the tarball installs correctly.

  fixes [#561](https://github.com/gpac/mp4box.js/issues/561)

## 2.4.0

### Minor Changes

- [#514](https://github.com/gpac/mp4box.js/pull/514) [`139d653`](https://github.com/gpac/mp4box.js/commit/139d65350f9ed92b543c031794959f5448cb66bd) Thanks [@y-guyon](https://github.com/y-guyon)! - feat: display `ftyp` minor_version as number or fourcc

- [#533](https://github.com/gpac/mp4box.js/pull/533) [`42064fd`](https://github.com/gpac/mp4box.js/commit/42064fd33e61c037bc799c8b8b8aa8932c3d2168) Thanks [@dukesook](https://github.com/dukesook)! - add `ItemComponentContentIDProperty` from GIMI

- [#549](https://github.com/gpac/mp4box.js/pull/549) [`4199d94`](https://github.com/gpac/mp4box.js/commit/4199d9411b1a027d11780954c9a5b9a95148e3bc) Thanks [@lideen](https://github.com/lideen)! - feat: add per-track initialization segments for segmentation

- [#540](https://github.com/gpac/mp4box.js/pull/540) [`865838e`](https://github.com/gpac/mp4box.js/commit/865838ea2a5850dfae9d99fd702e42f864942208) Thanks [@dukesook](https://github.com/dukesook)! - feat: add `cmpC` box from ISO/IEC 23001-17 FDAM2

### Patch Changes

- [#550](https://github.com/gpac/mp4box.js/pull/550) [`fdbdf11`](https://github.com/gpac/mp4box.js/commit/fdbdf115c688b3558a9a0309f411e5d3ab05e42f) Thanks [@lideen](https://github.com/lideen)! - fix: include nested QuickTime wave esds when deriving mp4a codec strings

- [#543](https://github.com/gpac/mp4box.js/pull/543) [`a08dba1`](https://github.com/gpac/mp4box.js/commit/a08dba1a103fa99b3d7c70847bafbaa5932347bb) Thanks [@rbouqueau](https://github.com/rbouqueau)! - fix: tfra box parsing didn't allow to display all information

- [#535](https://github.com/gpac/mp4box.js/pull/535) [`5b72b08`](https://github.com/gpac/mp4box.js/commit/5b72b087ada60d118a9057af17b13e9713ded576) Thanks [@dukesook](https://github.com/dukesook)! - add `entry_count` to `saio` box

- [`c6227fd`](https://github.com/gpac/mp4box.js/commit/c6227fd0c29ce4c26ac3a549fdf42313a4b1bc68) Thanks [@plantysnake](https://github.com/plantysnake)! - fixes to pass 7 ignored test files from File Format Conformance

- [#548](https://github.com/gpac/mp4box.js/pull/548) [`fe69a56`](https://github.com/gpac/mp4box.js/commit/fe69a56cfe2ba6eecdd112bae1b89e17b9b4db64) Thanks [@lideen](https://github.com/lideen)! - fix: reset fragmentation state on seek to prevent invalid fragment ranges

- [#539](https://github.com/gpac/mp4box.js/pull/539) [`871def4`](https://github.com/gpac/mp4box.js/commit/871def44b37803a67c0ece45020bca0434397476) Thanks [@dukesook](https://github.com/dukesook)! - warn if primary item id is invalid

- [#550](https://github.com/gpac/mp4box.js/pull/550) [`fdbdf11`](https://github.com/gpac/mp4box.js/commit/fdbdf115c688b3558a9a0309f411e5d3ab05e42f) Thanks [@lideen](https://github.com/lideen)! - fix: normalize QuickTime wave esds in fragmented init segments for MSE compatibility

  By default, segmentation writes MSE-compatible `mp4a.esds` sample entries when source
  QuickTime files store AAC decoder config under `mp4a.wave.esds`. This behavior can be
  disabled with `setSegmentOptions(..., { normalizeAudioSampleEntriesForMSE: false })`
  to preserve nested QuickTime `wave.esds` sample entries in initialization segments.
