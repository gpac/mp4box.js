import { av1CBox } from '#/boxes/av1C';
import { avcCBox } from '#/boxes/avcC';
import { av3cBox } from '#/boxes/av3c';
import { dca3Box } from '#/boxes/dca3';
import { dec3Box } from '#/boxes/dec3';
import { dfLaBox } from '#/boxes/dfLa';
import { sinfBox } from '#/boxes/defaults';
import { esdsBox } from '#/boxes/esds';
import { waveBox } from '#/boxes/qt/wave';
import { hvcCBox } from '#/boxes/hvcC';
import { lvcCBox } from '#/boxes/lvcC';
import { vpcCBox } from '#/boxes/vpcC';
import { vvcCBox } from '#/boxes/vvcC';
import { colrBox } from '#/boxes/colr';
import {
  AudioSampleEntry,
  MetadataSampleEntry,
  SubtitleSampleEntry,
  SystemSampleEntry,
  TextSampleEntry,
  VisualSampleEntry,
} from './base';

/** @bundle box-codecs.js */
function decimalToHex(d: number | string, padding?: number) {
  let hex = Number(d).toString(16);
  padding = typeof padding === 'undefined' ? 2 : padding;
  while (hex.length < padding) {
    hex = '0' + hex;
  }
  return hex;
}

class avcCSampleEntryBase extends VisualSampleEntry {
  avcC: avcCBox;
  avcCs: Array<avcCBox>;

  /** @bundle box-codecs.js */
  getCodec() {
    const baseCodec = super.getCodec();
    if (this.avcC) {
      return `${baseCodec}.${decimalToHex(this.avcC.AVCProfileIndication)}${decimalToHex(
        this.avcC.profile_compatibility,
      )}${decimalToHex(this.avcC.AVCLevelIndication)}`;
    } else {
      return baseCodec;
    }
  }
}

// Sample entries inheriting from Audio and Video
export class avc1SampleEntry extends avcCSampleEntryBase {
  static override readonly fourcc = 'avc1' as const;
  // ISO/IEC 14496-15:2024 5.4.2.1.2
  box_name = 'AVCSampleEntry' as const;
}

export class avc2SampleEntry extends avcCSampleEntryBase {
  static override readonly fourcc = 'avc2' as const;
  // ISO/IEC 14496-15:2024 5.4.2.1.2
  box_name = 'AVC2SampleEntry' as const;
}

export class avc3SampleEntry extends avcCSampleEntryBase {
  static override readonly fourcc = 'avc3' as const;
  // ISO/IEC 14496-15:2024 5.4.2.1.2
  box_name = 'AVCSampleEntry' as const;
}

export class avc4SampleEntry extends avcCSampleEntryBase {
  static override readonly fourcc = 'avc4' as const;
  // ISO/IEC 14496-15:2024 5.4.2.1.2
  box_name = 'AVC2SampleEntry' as const;
}

export class av01SampleEntry extends VisualSampleEntry {
  av1C: av1CBox;
  av1Cs: Array<av1CBox>;

  static override readonly fourcc = 'av01' as const;

  // AV1 Codec ISO Media File Format Binding v1.2.0 Section 2.2.3
  box_name = 'AV1SampleEntry' as const;

  /** @bundle box-codecs.js */
  getCodec(): string {
    // NOTE:    was before `const baseCodec = SampleEntry.prototype.getCodec.call(this);`
    const baseCodec = super.getCodec();

    const level_idx_0 = this.av1C.seq_level_idx_0;
    const level = level_idx_0 < 10 ? '0' + level_idx_0 : level_idx_0;
    let bitdepth: string;
    if (this.av1C.seq_profile === 2 && this.av1C.high_bitdepth === 1) {
      bitdepth = this.av1C.twelve_bit === 1 ? '12' : '10';
    } else if (this.av1C.seq_profile <= 2) {
      bitdepth = this.av1C.high_bitdepth === 1 ? '10' : '08';
    }
    // TODO need to parse the SH to find color config
    return (
      baseCodec +
      '.' +
      this.av1C.seq_profile +
      '.' +
      level +
      (this.av1C.seq_tier_0 ? 'H' : 'M') +
      '.' +
      bitdepth
    ); //+"."+this.av1C.monochrome+"."+this.av1C.chroma_subsampling_x+""+this.av1C.chroma_subsampling_y+""+this.av1C.chroma_sample_position;
  }
}

export class avs3SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'avs3' as const;
  box_name = 'AVS3VideoSampleEntry' as const;

  av3c: av3cBox;

  getCodec(): string {
    const profile = this.av3c.sequence_header?.data.profile_id
      ? this.av3c.sequence_header.data.profile_id.toString(16)
      : 'XX';
    const level = this.av3c.sequence_header?.data.level_id
      ? this.av3c.sequence_header.data.level_id.toString(16)
      : 'XX';
    return `${super.getCodec()}.${profile}.${level}`;
  }
}

export class dav1SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'dav1' as const;
}

class hvcCSampleEntryBase extends VisualSampleEntry {
  hvcC: hvcCBox;
  hvcCs: Array<hvcCBox>;

  /** @bundle box-codecs.js */
  getCodec(): string {
    let baseCodec = super.getCodec();
    if (this.hvcC) {
      baseCodec += '.';
      switch (this.hvcC.general_profile_space) {
        case 0:
          baseCodec += '';
          break;
        case 1:
          baseCodec += 'A';
          break;
        case 2:
          baseCodec += 'B';
          break;
        case 3:
          baseCodec += 'C';
          break;
      }
      baseCodec += this.hvcC.general_profile_idc;
      baseCodec += '.';
      let val = this.hvcC.general_profile_compatibility;
      let reversed = 0;
      for (let i = 0; i < 32; i++) {
        reversed |= val & 1;
        if (i === 31) break;
        reversed <<= 1;
        val >>= 1;
      }
      baseCodec += decimalToHex(reversed, 0);
      baseCodec += '.';
      if (this.hvcC.general_tier_flag === 0) {
        baseCodec += 'L';
      } else {
        baseCodec += 'H';
      }
      baseCodec += this.hvcC.general_level_idc;
      let hasByte = false;
      let constraint_string = '';
      for (let i = 5; i >= 0; i--) {
        if (this.hvcC.general_constraint_indicator[i] || hasByte) {
          constraint_string =
            '.' + decimalToHex(this.hvcC.general_constraint_indicator[i], 0) + constraint_string;
          hasByte = true;
        }
      }
      baseCodec += constraint_string;
    }
    return baseCodec;
  }
}

export class hvc1SampleEntry extends hvcCSampleEntryBase {
  static override readonly fourcc = 'hvc1' as const;
  // ISO/IEC 14496-15:2024 8.4.1.1.2
  box_name = 'HEVCSampleEntry' as const;
}

export class hvc2SampleEntry extends hvcCSampleEntryBase {
  static override readonly fourcc = 'hvc2' as const;
}

export class hev1SampleEntry extends hvcCSampleEntryBase {
  static override readonly fourcc = 'hev1' as const;
  // ISO/IEC 14496-15:2024 8.4.1.1.2
  box_name = 'HEVCSampleEntry' as const;
  colrs: Array<colrBox> = [];
  subBoxNames = ['colr'] as const;
}

export class hev2SampleEntry extends hvcCSampleEntryBase {
  static override readonly fourcc = 'hev2' as const;
}

export class hvt1SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'hvt1' as const;
  // ISO/IEC 14496-15:2024 10.5.2.2
  box_name = 'HEVCTileSampleSampleEntry' as const;
}

export class lhe1SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'lhe1' as const;
  // ISO/IEC 14496-15:2024 9.5.3.1.2
  box_name = 'LHEVCSampleEntry' as const;
}

export class lhv1SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'lhv1' as const;
  // ISO/IEC 14496-15:2024 9.5.3.1.2
  box_name = 'LHEVCSampleEntry' as const;
}

export class lvc1SampleEntry extends VisualSampleEntry {
  lvcC: lvcCBox;
  lvcCs: Array<lvcCBox>;

  static override readonly fourcc = 'lvc1' as const;
  // ISO/IEC 14496-15:2024 13.4.1.2
  box_name = 'LCEVCSampleEntry' as const;

  /** @bundle box-codecs.js */
  getCodec(): string {
    let baseCodec = super.getCodec();
    if (this.lvcC) {
      baseCodec += '.';
      baseCodec += 'vprf';
      baseCodec += this.lvcC.LCEVCProfileIndication;
      baseCodec += '.';
      baseCodec += 'vlev';
      baseCodec += this.lvcC.LCEVCLevelIndication;
    }
    return baseCodec;
  }
}

export class dvh1SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'dvh1' as const;
}

export class dvheSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'dvhe' as const;
}

/** @babel box-codecs.js */
class vvcCSampleEntryBase extends VisualSampleEntry {
  vvcC: vvcCBox;
  vvcCs: Array<vvcCBox>;
  getCodec() {
    let baseCodec = super.getCodec();
    if (this.vvcC) {
      baseCodec += '.' + this.vvcC.general_profile_idc;
      if (this.vvcC.general_tier_flag) {
        baseCodec += '.H';
      } else {
        baseCodec += '.L';
      }
      baseCodec += this.vvcC.general_level_idc;

      let constraint_string = '';
      if (this.vvcC.general_constraint_info) {
        // Rebuild the bytes as stored in the record: general_constraint_info holds 8 bits per entry
        // starting after the two flags, except for the last entry, which holds the last 6 bits
        const gci = this.vvcC.general_constraint_info;
        const bytes = [];
        let byte = 0;
        byte |= this.vvcC.ptl_frame_only_constraint_flag << 7;
        byte |= this.vvcC.ptl_multilayer_enabled_flag << 6;
        let last_nonzero: number;
        for (let i = 0; i < gci.length; ++i) {
          if (i < gci.length - 1) {
            byte |= gci[i] >> 2;
          } else {
            byte |= gci[i] & 0x3f;
          }
          bytes.push(byte);
          if (byte) {
            last_nonzero = i;
          }

          byte = (gci[i] & 0x03) << 6;
        }

        if (last_nonzero === undefined) {
          constraint_string = '.CA';
        } else {
          constraint_string = '.C';
          const base32_chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
          let held_bits = 0;
          let num_held_bits = 0;
          for (let i = 0; i <= last_nonzero; ++i) {
            held_bits = (held_bits << 8) | bytes[i];
            num_held_bits += 8;

            while (num_held_bits >= 5) {
              const val = (held_bits >> (num_held_bits - 5)) & 0x1f;
              constraint_string += base32_chars[val];

              num_held_bits -= 5;
              held_bits &= (1 << num_held_bits) - 1;
            }
          }
          if (num_held_bits) {
            held_bits <<= 5 - num_held_bits; // right-pad with zeros to 5 bits (is this correct?)
            constraint_string += base32_chars[held_bits & 0x1f];
          }
        }
      }
      baseCodec += constraint_string;
    }
    return baseCodec;
  }
}

export class vvc1SampleEntry extends vvcCSampleEntryBase {
  static override readonly fourcc = 'vvc1' as const;
  // ISO/IEC 14496-15:2024 11.3.1.2
  box_name = 'VvcSampleEntry' as const;
}

export class vvi1SampleEntry extends vvcCSampleEntryBase {
  static override readonly fourcc = 'vvi1' as const;
  // ISO/IEC 14496-15:2024 11.3.1.2
  box_name = 'VvcSampleEntry' as const;
}

export class vvs1SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'vvs1' as const;
  // ISO/IEC 14496-15:2024 11.3.1.2
  box_name = 'VvcSampleEntry' as const;
}

export class vvcNSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'vvcN' as const;
  // ISO/IEC 14496-15:2024 11.3.3.1.2
  box_name = 'VvcNonVCLSampleEntry' as const;
}

class vpcCSampleEntryBase extends VisualSampleEntry {
  vpcC: vpcCBox;
  vpcCs: Array<vpcCBox>;
  getCodec() {
    const baseCodec = super.getCodec();
    let level: number | string = this.vpcC.level;
    if (level === 0) {
      level = '00';
    }
    let bitDepth: number | string = this.vpcC.bitDepth;
    if (bitDepth === 8) {
      bitDepth = '08';
    }
    const codec = `${baseCodec}.0${this.vpcC.profile}.${level}.${bitDepth}`;
    // The optional fields can only be left out when they have their default values: 4:2:0
    // colocated with luma, BT.709 primaries, transfer and matrix, and legal range
    const vpcC = this.vpcC;
    const optional = [
      vpcC.chromaSubsampling,
      vpcC.colourPrimaries,
      vpcC.transferCharacteristics,
      vpcC.matrixCoefficients,
      vpcC.videoFullRangeFlag,
    ];
    if (vpcC.version === 1 && optional.join('.') !== '1.1.1.1.0') {
      return `${codec}.${optional.map(value => String(value).padStart(2, '0')).join('.')}`;
    }
    return codec;
  }
}

export class vp08SampleEntry extends vpcCSampleEntryBase {
  static override readonly fourcc = 'vp08' as const;
}

export class vp09SampleEntry extends vpcCSampleEntryBase {
  static override readonly fourcc = 'vp09' as const;
}

export class j2kiSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'j2ki' as const;
  // ISO/IEC 15444-16:2021 Section 7.3
  box_name = 'J2KSampleEntry' as const;
}

export class mjp2SampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'mjp2' as const;
}

export class mjpgSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'mjpg' as const;
}

export class uncvSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'uncv' as const;
  // ISO/IEC 23001-17:2024 4.2
  box_name = 'UncompressedVideoSampleEntry' as const;
}

export class mp4vSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'mp4v' as const;
  // ISO/IEC 14496-14:2020 Section 6.7.3
  box_name = 'MP4VisualSampleEntry' as const;

  esds: esdsBox;
  esdss: Array<esdsBox>;

  getCodec() {
    const baseCodec = super.getCodec();
    if (this.esds && this.esds.esd) {
      const oti = this.esds.esd.getOTI();
      // RFC 6381: for MPEG-4 Visual (0x20), the profile and level indication follows the OTI
      const profileLevel = oti === 0x20 ? this.esds.esd.getVisualProfileLevel() : undefined;
      return (
        baseCodec +
        '.' +
        decimalToHex(oti).toUpperCase() +
        (profileLevel !== undefined ? '.' + profileLevel : '')
      );
    } else {
      return baseCodec;
    }
  }
}

export class mp4aSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'mp4a' as const;
  // ISO/IEC 14496-14:2020 Section 6.7.3
  box_name = 'MP4AudioSampleEntry' as const;

  esds: esdsBox;
  esdss: Array<esdsBox>;
  wave: waveBox;

  getCodec() {
    const baseCodec = super.getCodec();
    const esds = this.esds ?? this.wave?.esds;
    if (esds && esds.esd) {
      const oti = esds.esd.getOTI();
      const dsi = esds.esd.getAudioConfig();
      // RFC 6381 hexadecimal OTI, written in uppercase as MP4Box does (Chromium only knows mp4a.6B)
      return baseCodec + '.' + decimalToHex(oti).toUpperCase() + (dsi ? '.' + dsi : '');
    } else {
      return baseCodec;
    }
  }
}

export class m4aeSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'm4ae' as const;
}

export class ac_3SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'ac-3' as const;
}

export class ac_4SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'ac-4' as const;
}

export class ec_3SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'ec-3' as const;

  dec3: dec3Box;

  getChannelCount() {
    // Independent substreams represent separate programs; use the first, not their sum.
    const substream = this.dec3?.ind_subs?.[0];
    if (!substream) return super.getChannelCount();

    // ETSI TS 102 366, Table 4.3 and F.6.2.9/F.6.2.10.
    let channels = [2, 1, 2, 3, 3, 4, 4, 5][substream.acmod] + substream.lfeon;
    if (substream.num_dep_sub > 0) {
      // Table F.6.1 lists additional unique channels, including pairs and single channels.
      const channelCounts = [2, 2, 1, 1, 2, 2, 2, 1, 1];
      for (let bit = 0; bit < channelCounts.length; bit++) {
        if (substream.chan_loc & (1 << bit)) channels += channelCounts[bit];
      }
    }
    return channels;
  }
}

export class mlpaSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'mlpa' as const;
  box_name = 'MLPSampleEntry' as const;
  // Dolby TrueHD stores samplerate as a plain 32-bit integer, not 16.16
  protected override samplerate_frac_bits = 0;
}

export class OpusSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'Opus' as const;
}

export class mha1SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'mha1' as const;
}

export class mha2SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'mha2' as const;
}

export class mhm1SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'mhm1' as const;
}

export class mhm2SampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'mhm2' as const;
}

export class fLaCSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'fLaC' as const;

  dfLa: dfLaBox;

  getSampleRate() {
    // The samplerate field cannot hold more than 65535 Hz (it holds 48000 for 96 kHz),
    // so the real rate is the one in the STREAMINFO block of dfLa.
    return this.dfLa?.samplerate || super.getSampleRate();
  }
}

export class av3aSampleEntry extends AudioSampleEntry {
  // AATF (AVS3 Audio Transport Format) audio sample entry
  static override readonly fourcc = 'av3a' as const;
  box_name = 'AVS3AudioSampleEntry' as const;

  dca3: dca3Box;

  getCodec() {
    return `${super.getCodec()}.${this.dca3.get_audio_codec_id_str()}`;
  }
}

export class a3asSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'a3as' as const;
}

// Encrypted sample entries
export class encvSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'encv' as const;
}

export class encaSampleEntry extends AudioSampleEntry {
  static override readonly fourcc = 'enca' as const;
}

export class encuSampleEntry extends SubtitleSampleEntry {
  static override readonly fourcc = 'encu' as const;
  subBoxNames = ['sinf'] as const;

  sinfs: Array<sinfBox> = [];
}

export class encsSampleEntry extends SystemSampleEntry {
  static override readonly fourcc = 'encs' as const;
  subBoxNames = ['sinf'] as const;

  sinfs: Array<sinfBox> = [];
}

export class mp4sSampleEntry extends SystemSampleEntry {
  static override readonly fourcc = 'mp4s' as const;

  esds: esdsBox;
}

export class enctSampleEntry extends TextSampleEntry {
  static override readonly fourcc = 'enct' as const;
  subBoxNames = ['sinf'] as const;

  sinfs: Array<sinfBox> = [];
}

export class encmSampleEntry extends MetadataSampleEntry {
  static override readonly fourcc = 'encm' as const;
  subBoxNames = ['sinf'] as const;

  sinfs: Array<sinfBox> = [];
}

// Restricted sample entries
export class resvSampleEntry extends VisualSampleEntry {
  static override readonly fourcc = 'resv' as const;
  // ISO/IEC 14496-12:2022 Section 8.15
  box_name = 'RestrictedVideoSampleEntry' as const;
}
