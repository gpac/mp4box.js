import {
  createFile,
  DataStream,
  MP4BoxBuffer,
  Textin4Parser,
  TX3GParser,
  VTTin4Parser,
  XMLSubtitlein4Parser,
} from '../entries/all';
import type { Sample } from '../entries/types';

/** A view of the given bytes in the middle of a larger buffer */
function embed(bytes: ArrayLike<number>) {
  const buffer = new Uint8Array(bytes.length + 16).fill(0x5a);
  buffer.set(bytes, 8);
  return buffer.subarray(8, 8 + bytes.length);
}

function ascii(text: string) {
  return Array.from(text, char => char.charCodeAt(0));
}

const written = (stream: DataStream) => Array.from(new Uint8Array(stream.buffer));

describe('DataStream writes typed array views', () => {
  test('writeUint8Array and writeInt8Array', () => {
    const stream = new DataStream();
    stream.writeUint8Array(new Uint8Array([1, 2, 3, 4]).subarray(2));
    stream.writeInt8Array(new Int8Array([1, 2, -3, 4]).subarray(2));
    expect(written(stream)).toEqual([3, 4, 0xfd, 4]);
  });

  test('16-bit arrays', () => {
    const stream = new DataStream();
    stream.writeUint16Array(new Uint16Array([1, 2, 3]).subarray(1));
    stream.writeInt16Array(new Int16Array([1, 2, -3]).subarray(1));
    expect(written(stream)).toEqual([0, 2, 0, 3, 0, 2, 0xff, 0xfd]);
  });

  test('32-bit arrays', () => {
    const stream = new DataStream();
    stream.writeUint32Array(new Uint32Array([1, 2]).subarray(1));
    stream.writeInt32Array(new Int32Array([1, -2]).subarray(1));
    stream.writeFloat32Array(new Float32Array([1, 2.5]).subarray(1));
    stream.seek(0);
    expect(stream.readUint32()).toBe(2);
    expect(stream.readInt32()).toBe(-2);
    expect(stream.readFloat32()).toBe(2.5);
  });

  test('64-bit floats', () => {
    const stream = new DataStream();
    stream.writeFloat64Array(new Float64Array([1, 2.5]).subarray(1));
    stream.seek(0);
    expect(stream.readFloat64()).toBe(2.5);
  });
});

test('Segments samples that are views into a larger buffer', () => {
  const mp4 = createFile();
  const id = mp4.addTrack({ type: 'avc1', width: 16, height: 16 });
  mp4.addSample(id, embed([1, 2, 3]), { duration: 1, dts: 0, cts: 0, is_sync: true });
  mp4.addSample(id, embed([4, 5]), { duration: 1, dts: 1, cts: 1 });
  const init = new DataStream();
  mp4.moov.write(init);

  const fragment = mp4.createFragment(id, 0, 1, init);
  const parsed = createFile(true);
  parsed.appendBuffer(MP4BoxBuffer.fromArrayBuffer(fragment.buffer, 0), true);

  expect(parsed.mdats).toHaveLength(1);
  expect(parsed.mdats[0].size).toBe(8 + 5);
  const trak = parsed.getTrackById(id);
  expect(Array.from(parsed.getSample(trak, 0).data)).toEqual([1, 2, 3]);
  expect(Array.from(parsed.getSample(trak, 1).data)).toEqual([4, 5]);
});

describe('Text parsers read samples that are views into a larger buffer', () => {
  const sampleOf = (bytes: Array<number>) => ({ data: embed(bytes) }) as unknown as Sample;

  test('WebVTT', () => {
    const cue = [0, 0, 0, 18, ...ascii('vttc'), 0, 0, 0, 10, ...ascii('payl'), ...ascii('hi')];
    // more of the same follows the sample in the underlying buffer
    const data = new Uint8Array([...cue, ...cue]).subarray(0, cue.length);
    expect(new VTTin4Parser().parseSample(data)).toHaveLength(1);
  });

  test('XML subtitles', () => {
    expect(new XMLSubtitlein4Parser().parseSample(sampleOf(ascii('<tt/>'))).documentString).toBe(
      '<tt/>',
    );
  });

  test('Plain text', () => {
    expect(new Textin4Parser().parseSample(sampleOf(ascii('text')))).toBe('text');
    expect(new Textin4Parser().parseConfig(embed([0, 0, 0, 0, ...ascii('cfg'), 0]))).toBe('cfg');
  });

  test('3GPP timed text', () => {
    expect(new TX3GParser().parseSample(sampleOf([0, 2, ...ascii('hi')]))).toBe('hi');
  });
});
