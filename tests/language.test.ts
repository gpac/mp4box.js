import { createFile, DataStream, Endianness, MP4BoxBuffer } from '../entries/all';
import type { elngBox } from '../src/boxes/elng';

function hex(value: string) {
  const bytes = new Uint8Array(value.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(value.slice(2 * i, 2 * i + 2), 16);
  return bytes;
}

function write(box: elngBox) {
  const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
  box.write(stream);
  return new Uint8Array(stream.buffer, 0, stream.getPosition());
}

function createAndReload(language?: string) {
  const mp4 = createFile();
  mp4.addTrack({ type: 'avc1', width: 320, height: 240, timescale: 1000, language });
  const buffer = mp4.getBuffer().buffer as ArrayBuffer;
  const reloaded = createFile();
  let info;
  reloaded.onReady = i => (info = i);
  reloaded.appendBuffer(MP4BoxBuffer.fromArrayBuffer(buffer.slice(0), 0));
  reloaded.flush();
  const mdia = reloaded.moov.traks[0].mdia;
  return { mdhd: mdia.mdhd, elng: mdia.elng, info };
}

describe('elng', () => {
  it('reads the language without the terminating null and writes it back unchanged', () => {
    const bytes = hex(
      [
        '00000012656c6e67', // size 18, 'elng'
        '00000000', // version 0, flags
        '656e2d555300', // 'en-US' and its null terminator
      ].join(''),
    );
    const mp4 = createFile();
    mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes.slice().buffer, 0));
    mp4.flush();
    const box = mp4.boxes.find(b => b.type === 'elng') as elngBox;
    expect(box.extended_language).toBe('en-US');
    expect(write(box)).toEqual(bytes);
  });
});

describe('addTrack language', () => {
  it('writes und when no language is given', () => {
    const { mdhd, elng, info } = createAndReload();
    expect(mdhd.languageString).toBe('und');
    expect(elng.extended_language).toBe('und');
    expect(info.tracks[0].language).toBe('und');
  });

  it('writes a three-letter code in mdhd and elng', () => {
    const { mdhd, elng, info } = createAndReload('eng');
    expect(mdhd.languageString).toBe('eng');
    expect(elng.extended_language).toBe('eng');
    expect(info.tracks[0].language).toBe('eng');
  });

  it('keeps a BCP 47 tag in elng and writes und in mdhd', () => {
    const { mdhd, elng, info } = createAndReload('en-US');
    expect(mdhd.languageString).toBe('und');
    expect(elng.size).toBe(18);
    expect(elng.extended_language).toBe('en-US');
    expect(info.tracks[0].language).toBe('en-US');
  });
});
