import { FullBox } from '#/box';
import type { MultiBufferStream } from '#/buffer';

export class cminBox extends FullBox {
  static override readonly fourcc = 'cmin' as const;
  box_name = 'CameraIntrinsicMatrixProperty' as const;

  focal_length_x: number;
  principal_point_x: number;
  principal_point_y: number;
  focal_length_y: number;
  skew_factor: number;

  parse(stream: MultiBufferStream) {
    this.parseFullHeader(stream);
    this.focal_length_x = stream.readInt32();
    this.principal_point_x = stream.readInt32();
    this.principal_point_y = stream.readInt32();
    if (this.flags & 0x1) {
      this.focal_length_y = stream.readInt32();
      this.skew_factor = stream.readInt32();
    }
  }
}
