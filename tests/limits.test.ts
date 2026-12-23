import {
  createFile,
  Log,
  MP4BoxBuffer,
  VTTin4Parser,
  type ISOFileParseOptions,
  type stszBox,
  type trunBox,
} from '../entries/all';

function ascii(value: string) {
  return new Uint8Array(Array.from(value, char => char.charCodeAt(0)));
}

function concat(...parts: Array<Uint8Array>) {
  const bytes = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

function u16(value: number) {
  const bytes = new Uint8Array(2);
  new DataView(bytes.buffer).setUint16(0, value);
  return bytes;
}

function u32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
}

function u64(value: number) {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, BigInt(value));
  return bytes;
}

function box(type: string, ...payload: Array<Uint8Array>) {
  const body = concat(...payload);
  return concat(u32(8 + body.length), ascii(type), body);
}

function fullBox(type: string, version: number, flags: number, ...payload: Array<Uint8Array>) {
  return box(type, u32(((version << 24) | flags) >>> 0), ...payload);
}

function ftyp(brand: string) {
  return box('ftyp', ascii(brand), new Uint8Array(4), ascii(brand));
}

function parse(options: ISOFileParseOptions, ...boxes: Array<Uint8Array>) {
  const bytes = concat(...boxes);
  const mp4 = createFile(false, undefined, options);
  const onError = vi.fn();
  mp4.onError = onError;
  mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes.buffer, 0));
  mp4.flush();
  return { mp4, onError };
}

function stsz(sampleSize: number, sampleCount: number, ...sizes: Array<number>) {
  return fullBox('stsz', 0, 0, u32(sampleSize), u32(sampleCount), ...sizes.map(u32));
}

function trun(flags: number, sampleCount: number, ...entries: Array<number>) {
  return fullBox('trun', 0, flags, u32(sampleCount), ...entries.map(u32));
}

function avif(extentOffset: number, extentLength: Uint8Array, lengthSize: number) {
  const hdlr = fullBox('hdlr', 0, 0, u32(0), ascii('pict'), new Uint8Array(13));
  const pitm = fullBox('pitm', 0, 0, u16(1));
  const infe = fullBox('infe', 2, 0, u16(1), u16(0), ascii('av01'), new Uint8Array(1));
  const iinf = fullBox('iinf', 0, 0, u16(1), infe);
  // version 1, offset_size 4, length_size as given, one item with one extent
  const iloc = fullBox(
    'iloc',
    1,
    0,
    new Uint8Array([0x40 | lengthSize, 0]),
    u16(1),
    u16(1),
    u16(0),
    u16(0),
    u16(1),
    u32(extentOffset),
    extentLength,
  );
  return fullBox('meta', 0, 0, hdlr, pitm, iinf, iloc);
}

describe('limits on sizes declared by the file', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockReturnValue(undefined);
    vi.spyOn(Log, 'warn').mockReturnValue(undefined);
    vi.spyOn(Log, 'info').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects an stsz with a constant size and a count past maxImplicitSamples', () => {
    const { mp4, onError } = parse({}, ftyp('isom'), stsz(1, 0x10000000));

    expect(mp4.getBox('stsz')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('still reads an stsz with a constant size', () => {
    const { mp4, onError } = parse({}, ftyp('isom'), stsz(7, 3));

    expect((mp4.getBox('stsz') as stszBox).sample_sizes).toEqual([7, 7, 7]);
    expect(onError).not.toHaveBeenCalled();
  });

  it('counts implicit samples across boxes against maxImplicitSamples', () => {
    const { mp4, onError } = parse({ maxImplicitSamples: 5 }, ftyp('isom'), stsz(1, 3), trun(0, 3));

    expect(mp4.getBox('stsz')).toBeDefined();
    expect(mp4.getBox('trun')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('rejects an stsz that declares more sizes than it holds', () => {
    const { mp4, onError } = parse({}, ftyp('isom'), stsz(0, 1000, 10, 20));

    expect(mp4.getBox('stsz')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('still reads an stsz with one size per sample', () => {
    const { mp4 } = parse({}, ftyp('isom'), stsz(0, 2, 10, 20));

    expect((mp4.getBox('stsz') as stszBox).sample_sizes).toEqual([10, 20]);
  });

  it('rejects a trun with no per-sample fields and a huge count', () => {
    const { mp4, onError } = parse({}, ftyp('isom'), trun(0, 0xffffffff));

    expect(mp4.getBox('trun')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('rejects a trun that declares more entries than it holds', () => {
    // flags 0x200: one sample_size per sample
    const { mp4, onError } = parse({}, ftyp('isom'), trun(0x200, 1000, 10, 20));

    expect(mp4.getBox('trun')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('still reads a trun with one entry per sample', () => {
    const { mp4 } = parse({}, ftyp('isom'), trun(0x200, 2, 10, 20));

    expect((mp4.getBox('trun') as trunBox).sample_size).toEqual([10, 20]);
  });

  it('stops at boxes nested too deep instead of overflowing the stack', () => {
    let nested = box('free');
    for (let i = 0; i < 5000; i++) nested = box('udta', nested);
    const { mp4, onError } = parse({}, ftyp('isom'), nested);

    expect(mp4.getBox('udta')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('still parses boxes nested a few levels deep', () => {
    let nested = box('free');
    for (let i = 0; i < 50; i++) nested = box('udta', nested);
    const { mp4, onError } = parse({}, ftyp('isom'), nested);

    expect(mp4.getBox('udta')).toBeDefined();
    expect(onError).not.toHaveBeenCalled();
  });

  it('does not reserve the size an iloc extent declares before the data arrives', () => {
    // one extent of 128 GB at offset 0
    const { mp4 } = parse({}, ftyp('avif'), avif(0, u64(0x2000000000), 8));

    const item = mp4.items[1];
    expect(item.size).toBe(0x2000000000);
    expect(item.data.byteLength).toBeLessThan(1024);
  });

  it('still reads an item whose data is in the file', () => {
    const payload = ascii('item payload');
    const header = ftyp('avif');
    const meta = avif(0, u32(payload.length), 4);
    const mdatStart = header.length + meta.length + 8;
    const { mp4 } = parse(
      {},
      header,
      avif(mdatStart, u32(payload.length), 4),
      box('mdat', payload),
    );

    expect(Array.from(mp4.getItem(1).data)).toEqual(Array.from(payload));
  });

  it('rejects an esds descriptor longer than the box', () => {
    // DecoderSpecificInfo (tag 5) declaring 0x0FFFFFFF bytes
    const esds = fullBox('esds', 0, 0, new Uint8Array([0x05, 0xff, 0xff, 0xff, 0x7f, 0x00]));
    const { mp4, onError } = parse({}, ftyp('isom'), esds);

    expect(mp4.getBox('esds')).toBeUndefined();
    expect(onError).toHaveBeenCalled();
  });

  it('returns from a WebVTT sample that ends in a byte that is not a box', () => {
    const cues = new VTTin4Parser().parseSample(concat(box('vttc'), new Uint8Array([0x5d])));

    expect(cues).toHaveLength(1);
  });
});
