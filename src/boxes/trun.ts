import { FullBox } from '#/box';
import type { MultiBufferStream } from '#/buffer';
import {
  ErrorCode,
  TRUN_FLAGS_CTS_OFFSET,
  TRUN_FLAGS_DATA_OFFSET,
  TRUN_FLAGS_DURATION,
  TRUN_FLAGS_FIRST_FLAG,
  TRUN_FLAGS_FLAGS,
  TRUN_FLAGS_SIZE,
} from '#/constants';
import { Log } from '#/log';
import { claimImplicitSamples } from '#/parser';

export class trunBox extends FullBox {
  static override readonly fourcc = 'trun' as const;
  box_name = 'TrackRunBox' as const;

  sample_count: number;
  data_offset: number;
  first_sample_flags: number;
  sample_duration: Array<number> = [];
  sample_size: Array<number> = [];
  sample_flags: Array<number> = [];
  sample_composition_time_offset: Array<number> = [];
  data_offset_position: number;

  parse(stream: MultiBufferStream) {
    this.parseFullHeader(stream);
    let readBytes = 0;
    this.sample_count = stream.readUint32();
    readBytes += 4;
    if (this.size - this.hdr_size > readBytes && this.flags & TRUN_FLAGS_DATA_OFFSET) {
      this.data_offset = stream.readInt32(); //signed
      readBytes += 4;
    } else {
      this.data_offset = 0;
    }
    if (this.size - this.hdr_size > readBytes && this.flags & TRUN_FLAGS_FIRST_FLAG) {
      this.first_sample_flags = stream.readUint32();
      readBytes += 4;
    } else {
      this.first_sample_flags = 0;
    }
    this.sample_duration = [];
    this.sample_size = [];
    this.sample_flags = [];
    this.sample_composition_time_offset = [];
    let entrySize = 0;
    for (const flag of [
      TRUN_FLAGS_DURATION,
      TRUN_FLAGS_SIZE,
      TRUN_FLAGS_FLAGS,
      TRUN_FLAGS_CTS_OFFSET,
    ]) {
      if (this.flags & flag) entrySize += 4;
    }
    if (entrySize === 0) {
      // every sample takes the defaults, so nothing in the box limits the count
      if (!claimImplicitSamples(stream, this.sample_count, 'trun')) {
        return ErrorCode.ERR_INVALID_DATA;
      }
    } else {
      if (this.sample_count * entrySize > this.size - this.hdr_size - readBytes) {
        Log.error(
          'BoxParser',
          `trun declares ${this.sample_count} samples but has no room for their entries`,
        );
        return ErrorCode.ERR_INVALID_DATA;
      }
      for (let i = 0; i < this.sample_count; i++) {
        if (this.flags & TRUN_FLAGS_DURATION) {
          this.sample_duration[i] = stream.readUint32();
        }
        if (this.flags & TRUN_FLAGS_SIZE) {
          this.sample_size[i] = stream.readUint32();
        }
        if (this.flags & TRUN_FLAGS_FLAGS) {
          this.sample_flags[i] = stream.readUint32();
        }
        if (this.flags & TRUN_FLAGS_CTS_OFFSET) {
          if (this.version === 0) {
            this.sample_composition_time_offset[i] = stream.readUint32();
          } else {
            this.sample_composition_time_offset[i] = stream.readInt32(); //signed
          }
        }
      }
    }
  }

  /** @bundle writing/trun.js */
  write(stream: MultiBufferStream) {
    this.size = 4;
    if (this.flags & TRUN_FLAGS_DATA_OFFSET) {
      this.size += 4;
    }
    if (this.flags & TRUN_FLAGS_FIRST_FLAG) {
      this.size += 4;
    }
    if (this.flags & TRUN_FLAGS_DURATION) {
      this.size += 4 * this.sample_duration.length;
    }
    if (this.flags & TRUN_FLAGS_SIZE) {
      this.size += 4 * this.sample_size.length;
    }
    if (this.flags & TRUN_FLAGS_FLAGS) {
      this.size += 4 * this.sample_flags.length;
    }
    if (this.flags & TRUN_FLAGS_CTS_OFFSET) {
      this.size += 4 * this.sample_composition_time_offset.length;
    }
    this.writeHeader(stream);
    stream.writeUint32(this.sample_count);
    if (this.flags & TRUN_FLAGS_DATA_OFFSET) {
      this.data_offset_position = stream.getPosition();
      stream.writeInt32(this.data_offset); //signed
    }
    if (this.flags & TRUN_FLAGS_FIRST_FLAG) {
      stream.writeUint32(this.first_sample_flags);
    }
    for (let i = 0; i < this.sample_count; i++) {
      if (this.flags & TRUN_FLAGS_DURATION) {
        stream.writeUint32(this.sample_duration[i]);
      }
      if (this.flags & TRUN_FLAGS_SIZE) {
        stream.writeUint32(this.sample_size[i]);
      }
      if (this.flags & TRUN_FLAGS_FLAGS) {
        stream.writeUint32(this.sample_flags[i]);
      }
      if (this.flags & TRUN_FLAGS_CTS_OFFSET) {
        if (this.version === 0) {
          stream.writeUint32(this.sample_composition_time_offset[i]);
        } else {
          stream.writeInt32(this.sample_composition_time_offset[i]); //signed
        }
      }
    }
  }
}
