import { FullBox } from '#/box';
import type { MultiBufferStream } from '#/buffer';

export class CpatBox extends FullBox {
  static override readonly fourcc = 'cpat' as const;
  box_name = 'ComponentPatternDefinitionBox' as const;
  pattern_width: number;
  pattern_height: number;
  component_indices: Array<number>;
  component_gains: Array<number>;

  parse(stream: MultiBufferStream) {
    this.parseFullHeader(stream);
    this.pattern_width = stream.readUint16();
    this.pattern_height = stream.readUint16();
    const pattern_size = this.pattern_width * this.pattern_height;
    this.component_indices = [];
    this.component_gains = [];
    for (let i = 0; i < pattern_size; i++) {
      this.component_indices.push(stream.readUint32());
      this.component_gains.push(stream.readFloat32());
    }
  }
}
