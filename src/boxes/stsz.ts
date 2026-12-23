import { FullBox } from '#/box';
import type { MultiBufferStream } from '#/buffer';
import { ErrorCode } from '#/constants';
import { Log } from '#/log';
import { claimImplicitSamples } from '#/parser';

export class stszBox extends FullBox {
  static override readonly fourcc = 'stsz' as const;
  box_name = 'SampleSizeBox' as const;

  sample_sizes: Array<number>;
  sample_size: number;
  sample_count: number;

  parse(stream: MultiBufferStream) {
    this.parseFullHeader(stream);
    this.sample_sizes = [];
    if (this.version === 0) {
      this.sample_size = stream.readUint32();
      this.sample_count = stream.readUint32();
      if (this.sample_size === 0) {
        if (this.sample_count * 4 > this.size - (stream.getPosition() - this.start)) {
          Log.error(
            'BoxParser',
            `stsz declares ${this.sample_count} samples but has no room for their sizes`,
          );
          return ErrorCode.ERR_INVALID_DATA;
        }
        for (let i = 0; i < this.sample_count; i++) {
          this.sample_sizes.push(stream.readUint32());
        }
      } else {
        // nothing in the box limits this count, and one sample object is built per sample
        if (!claimImplicitSamples(stream, this.sample_count, 'stsz')) {
          return ErrorCode.ERR_INVALID_DATA;
        }
        for (let i = 0; i < this.sample_count; i++) {
          this.sample_sizes[i] = this.sample_size;
        }
      }
    }
  }

  /** @bundle writing/stsz.js */
  write(stream: MultiBufferStream) {
    let constant = true;
    this.version = 0;
    this.flags = 0;
    if (this.sample_sizes.length > 0 && this.sample_size === 0) {
      constant = false;
    }
    this.size = 8;
    if (!constant) {
      this.size += 4 * this.sample_sizes.length;
    }
    this.writeHeader(stream);
    stream.writeUint32(this.sample_size);
    stream.writeUint32(this.sample_sizes.length);
    if (!constant) {
      stream.writeUint32Array(this.sample_sizes);
    }
  }

  /** @bundle box-unpack.js */
  unpack(samples) {
    for (let i = 0; i < this.sample_sizes.length; i++) {
      samples[i].size = this.sample_sizes[i];
    }
  }
}
