import { FullBox } from '#/box';
import type { MultiBufferStream } from '#/buffer';

export class elngBox extends FullBox {
  static override readonly fourcc = 'elng' as const;
  box_name = 'ExtendedLanguageBox' as const;

  extended_language: string;

  parse(stream: MultiBufferStream) {
    this.parseFullHeader(stream);
    this.extended_language = stream.readCString(this.size - this.hdr_size);
  }

  /** @bundle writing/elng.js */
  write(stream: MultiBufferStream) {
    this.version = 0;
    this.flags = 0;
    this.size = this.extended_language.length + 1;
    this.writeHeader(stream);
    stream.writeCString(this.extended_language);
  }
}
