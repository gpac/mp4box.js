import { DataStream, MP4BoxBuffer, MultiBufferStream } from '../entries/all';
import type { cmexBox } from '../src/boxes/cmex';
import type { cminBox } from '../src/boxes/cmin';
import type { itaiBox } from '../src/boxes/itai';
import type { taicBox } from '../src/boxes/taic';
import { parseOneBox } from '../src/parser';

/** Parses a box, checks that it is written back unchanged and returns it */
function roundTrip<T>(type: string, flags: number, write: (stream: DataStream) => void) {
  const stream = new DataStream();
  stream.writeUint32(0);
  stream.writeString(type);
  stream.writeUint8(0); // version
  stream.writeUint24(flags);
  write(stream);
  stream.adjustUint32(0, stream.getPosition());
  const bytes = new Uint8Array(stream.buffer);

  const { box } = parseOneBox(
    new MultiBufferStream(MP4BoxBuffer.fromArrayBuffer(bytes.buffer, 0)),
    false,
  );
  const output = new DataStream();
  box.write(output);
  expect(new Uint8Array(output.buffer)).toEqual(bytes);
  return box as T;
}

test('taic', () => {
  const box = roundTrip<taicBox>('taic', 0, stream => {
    stream.writeUint64(7);
    stream.writeUint32(1000);
    stream.writeInt32(-2);
    stream.writeUint8(1 << 6);
  });
  expect(box).toMatchObject({
    time_uncertainty: 7,
    clock_resolution: 1000,
    clock_drift_rate: -2,
    clock_type: 1,
  });
});

test('itai', () => {
  const box = roundTrip<itaiBox>('itai', 0, stream => {
    stream.writeUint64(123456789);
    stream.writeUint8(0b10100000);
  });
  expect(box).toMatchObject({
    TAI_timestamp: 123456789,
    sychronization_state: 1,
    timestamp_generation_failure: 0,
    timestamp_is_modified: 1,
  });
});

test('cmin', () => {
  const matrix = { focal_length_x: 100, principal_point_x: 50, principal_point_y: -40 };
  const simple = roundTrip<cminBox>('cmin', 0, stream => {
    for (const value of [100, 50, -40]) stream.writeInt32(value);
  });
  expect(simple).toMatchObject(matrix);
  expect(simple.focal_length_y).toBeUndefined();

  const anisotropic = roundTrip<cminBox>('cmin', 1, stream => {
    for (const value of [100, 50, -40, 90, 3]) stream.writeInt32(value);
  });
  expect(anisotropic).toMatchObject({ ...matrix, focal_length_y: 90, skew_factor: 3 });
});

test('cmex', () => {
  // x and z position, 16-bit orientation, id
  const box = roundTrip<cmexBox>('cmex', 0x1 | 0x4 | 0x8 | 0x20, stream => {
    stream.writeInt32(-10);
    stream.writeInt32(30);
    for (const value of [1, -2, 3]) stream.writeInt16(value);
    stream.writeUint32(9);
  });
  expect(box).toMatchObject({ pos_x: -10, pos_z: 30, quat_x: 1, quat_y: -2, quat_z: 3, id: 9 });
  expect(box.pos_y).toBeUndefined();
});
