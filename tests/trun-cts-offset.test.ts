import { createFile, DataStream, Endianness, MP4BoxBuffer, type ISOFile } from '../entries/all';
import type { trunBox } from '../src/boxes/trun';

// the second sample is presented 40 before it is decoded, the fourth 1 before
const SAMPLES = [
  { dts: 0, cts: 40, duration: 40, is_sync: true },
  { dts: 40, cts: 0, duration: 40, is_sync: false },
  { dts: 80, cts: 80, duration: 40, is_sync: false },
  { dts: 120, cts: 119, duration: 40, is_sync: false },
];

function addSamples(mp4: ISOFile, track: number, samples: typeof SAMPLES) {
  for (const sample of samples) mp4.addSample(track, new Uint8Array([1, 2, 3]), sample);
}

function parse(buffers: Array<ArrayBuffer>) {
  const mp4 = createFile();
  let offset = 0;
  for (const buffer of buffers) {
    mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(buffer, offset));
    offset += buffer.byteLength;
  }
  mp4.flush();
  return mp4;
}

function timing(mp4: ISOFile, track: number) {
  return mp4
    .getTrackById(track)
    .samples.map(({ dts, cts, duration, is_sync }) => ({ dts, cts, duration, is_sync }));
}

function trunVersions(mp4: ISOFile) {
  return mp4.moofs.map(moof => (moof.trafs[0].truns[0] as trunBox).version);
}

describe('trun composition time offsets', () => {
  it('writes a version 1 trun for samples presented before they are decoded', () => {
    const mp4 = createFile();
    const track = mp4.addTrack({ timescale: 1000 });
    addSamples(mp4, track, SAMPLES);

    const ds = new DataStream();
    ds.endianness = Endianness.BIG_ENDIAN;
    mp4.write(ds);
    const parsed = parse([ds.buffer]);

    expect(trunVersions(parsed)).toEqual([0, 1, 0, 1]);
    expect(timing(parsed, track)).toEqual(SAMPLES);
  });

  it('keeps negative offsets when segmenting', () => {
    const mp4 = createFile();
    const track = mp4.addTrack({ timescale: 1000 });
    addSamples(mp4, track, SAMPLES);
    mp4.setSegmentOptions(track, undefined, { nbSamples: 3, rapAlignement: false });
    const buffers = [mp4.initializeSegmentation().buffer];
    mp4.onSegment = (_id, _user, buffer) => buffers.push(buffer);
    mp4.start();
    const parsed = parse(buffers);

    expect(trunVersions(parsed)).toEqual([1, 1]);
    expect(timing(parsed, track)).toEqual(SAMPLES);
  });
});
