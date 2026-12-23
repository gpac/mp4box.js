import { DataStream, MP4BoxBuffer, MultiBufferStream, type Box } from '../entries/all';
import { parseOneBox } from '../src/parser';

const CONTENT_ID_UUID = '261ef3741d975bbaacbd9d2c8ea73522';

function hex(value: string) {
  return Array.from(value.match(/../g), byte => parseInt(byte, 16));
}

/** A box with its size in the 64-bit field */
function largeBox(type: string, ...content: Array<number>) {
  const stream = new DataStream();
  stream.writeUint32(1);
  stream.writeString(type);
  stream.writeUint64(16 + content.length);
  stream.writeUint8Array(content);
  return Array.from(new Uint8Array(stream.buffer));
}

function parse(bytes: Array<number>) {
  const buffer = MP4BoxBuffer.fromArrayBuffer(new Uint8Array(bytes).buffer, 0);
  return parseOneBox(new MultiBufferStream(buffer), false).box;
}

function write(box: Box) {
  const stream = new DataStream();
  box.write(stream);
  return Array.from(new Uint8Array(stream.buffer));
}

describe('Boxes with a 64-bit size', () => {
  test('uuid box has its extended type after the size', () => {
    const bytes = largeBox('uuid', ...hex(CONTENT_ID_UUID), 0x69, 0x64, 0);
    const box = parse(bytes);
    expect(box.uuid).toBe(CONTENT_ID_UUID);
    expect(box).toHaveProperty('content_id', 'id');
    expect(write(box)).toEqual(bytes);
  });

  test('uuid box of an unknown type', () => {
    const uuid = '000102030405060708090a0b0c0d0e0f';
    const bytes = largeBox('uuid', ...hex(uuid), 1, 2, 3);
    const box = parse(bytes);
    expect(box.uuid).toBe(uuid);
    expect(Array.from(box.data)).toEqual([1, 2, 3]);
    expect(write(box)).toEqual(bytes);
  });

  const free = [0, 0, 0, 10, 0x66, 0x72, 0x65, 0x65, 1, 2];
  const url = [0, 0, 0, 12, 0x75, 0x72, 0x6c, 0x20, 0, 0, 0, 1];

  test.each([
    ['container', largeBox('edts', ...free)],
    ['nested containers', largeBox('udta', ...largeBox('edts', ...free))],
    ['dref', largeBox('dref', 0, 0, 0, 0, 0, 0, 0, 1, ...url)],
    ['stsd', largeBox('stsd', 0, 0, 0, 0, 0, 0, 0, 0)],
  ])('%s is written back unchanged', (_, bytes) => {
    expect(write(parse(bytes))).toEqual(bytes);
  });
});
