import { createFile, DataStream, Endianness, MP4BoxBuffer } from '../entries/all';
import { elstBox } from '../src/boxes/elst';

function writeAndParse(box: elstBox) {
  const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
  box.write(stream);
  const bytes = new Uint8Array(stream.buffer, 0, stream.getPosition());
  const mp4 = createFile();
  mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes.slice().buffer, 0));
  mp4.flush();
  return mp4.boxes.find(b => b.type === 'elst') as elstBox;
}

describe('elst', () => {
  it('writes a media_time that does not fit in a signed 32-bit integer as version 1', () => {
    const box = new elstBox();
    box.entries = [
      {
        segment_duration: 1000,
        media_time: 2 ** 31,
        media_rate_integer: 1,
        media_rate_fraction: 0,
      },
    ];
    const parsed = writeAndParse(box);
    expect(parsed.version).toBe(1);
    expect(parsed.entries[0].media_time).toBe(2 ** 31);
  });

  it('keeps version 0 for an empty edit', () => {
    const box = new elstBox();
    box.entries = [
      { segment_duration: 1000, media_time: -1, media_rate_integer: 1, media_rate_fraction: 0 },
    ];
    const parsed = writeAndParse(box);
    expect(parsed.version).toBe(0);
    expect(parsed.entries[0].media_time).toBe(-1);
  });
});
