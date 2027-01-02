import { createFile, MP4BoxBuffer, type Movie } from '../entries/all';

function box(type: string, ...children: Array<Uint8Array>) {
  const payload = Buffer.concat(children);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + payload.length, 0);
  header.write(type, 4, 'latin1');
  return Buffer.concat([header, payload]);
}

const ftyp = box('ftyp', Buffer.from('isom\0\0\0\0isom', 'latin1'));
const mvhdPayload = Buffer.alloc(100);
mvhdPayload.writeUInt32BE(1000, 12); // timescale
mvhdPayload.writeUInt32BE(5000, 16); // duration
const mvhd = box('mvhd', mvhdPayload);

function load(...boxes: Array<Uint8Array>) {
  const mp4 = createFile();
  const ready: Array<Movie> = [];
  const errors: Array<string> = [];
  mp4.onReady = info => ready.push(info);
  mp4.onError = (_module, message) => errors.push(message);
  const buffer = new Uint8Array(Buffer.concat(boxes)).buffer;
  mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(buffer, 0));
  mp4.flush();
  return { mp4, ready, errors };
}

describe('Files with missing boxes', () => {
  it.each([
    ['an empty moov', box('moov')],
    ['a moov with other boxes', box('moov', box('free'))],
  ])('should call onError once for %s', (_name, moov) => {
    const { mp4, ready, errors } = load(ftyp, moov);

    expect(ready).toEqual([]);
    expect(errors).toEqual(["Missing 'mvhd' box in 'moov' box"]);
    expect(mp4.getInfo().hasMoov).toBe(false);
  });

  it('should call onReady for a file without ftyp', () => {
    const { ready, errors } = load(box('moov', mvhd));

    expect(errors).toEqual([]);
    expect(ready).toHaveLength(1);
    expect(ready[0]).toMatchObject({ hasMoov: true, duration: 5000, timescale: 1000, brands: [] });
    expect(ready[0].mime).toBe('application/mp4; codecs=""; profiles=""');
  });
});
