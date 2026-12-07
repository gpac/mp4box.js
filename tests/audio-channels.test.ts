import { createFile, DataStream, Endianness, MP4BoxBuffer } from '../entries/all';
import { dec3Box } from '../src/boxes/dec3';
import { ec_3SampleEntry, mp4aSampleEntry } from '../src/boxes/sampleentries/sampleentry';

function ec3(acmod: number, lfeon = 0, chan_loc?: number) {
  const entry = new ec_3SampleEntry();
  entry.channel_count = 2;
  const dec3 = entry.addBox(new dec3Box());
  dec3.ind_subs = [
    {
      fscod: 0,
      bsid: 16,
      bsmod: 0,
      acmod,
      lfeon,
      num_dep_sub: chan_loc === undefined ? 0 : 1,
      chan_loc,
    },
  ];
  return { entry, dec3 };
}

describe('E-AC3 channel count', () => {
  it.for([
    [0, 2],
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 3],
    [5, 4],
    [6, 4],
    [7, 5],
  ])('uses acmod %i with and without LFE', ([acmod, channels]) => {
    expect(ec3(acmod).entry.getChannelCount()).toBe(channels);
    expect(ec3(acmod, 1).entry.getChannelCount()).toBe(channels + 1);
  });

  it.for([
    [0x001, 2], // Lc/Rc
    [0x002, 2], // Lrs/Rrs
    [0x004, 1], // Cs
    [0x008, 1], // Ts
    [0x010, 2], // Lsd/Rsd
    [0x020, 2], // Lw/Rw
    [0x040, 2], // Lvh/Rvh
    [0x080, 1], // Cvh
    [0x100, 1], // LFE2
    [0x000, 0], // replacement channels only
    [0x102, 3], // Lrs/Rrs and LFE2
  ])('adds dependent channels for chan_loc %i', ([chan_loc, channels]) => {
    expect(ec3(7, 1, chan_loc).entry.getChannelCount()).toBe(6 + channels);
  });

  it('does not sum independent audio programs', () => {
    const { entry, dec3 } = ec3(2);
    dec3.ind_subs.push(ec3(7, 1).dec3.ind_subs[0]);
    expect(entry.getChannelCount()).toBe(2);
  });

  it('keeps the container count without an independent substream', () => {
    const entry = new ec_3SampleEntry();
    entry.channel_count = 4;
    expect(entry.getChannelCount()).toBe(4);
    const dec3 = entry.addBox(new dec3Box());
    dec3.ind_subs = [];
    expect(entry.getChannelCount()).toBe(4);
  });

  it('keeps other audio sample entries unchanged', () => {
    const entry = new mp4aSampleEntry();
    entry.channel_count = 4;
    expect(entry.getChannelCount()).toBe(4);
  });

  it('reports parsed 5.1 metadata without changing the serialized channel_count', () => {
    const file = createFile();
    const dec3 = new dec3Box();
    // data_rate 640, one independent substream: bsid 16, acmod 7, lfeon 1, no dependents
    dec3.data = Uint8Array.of(0x14, 0x00, 0x20, 0x0f, 0x00);
    file.addTrack({ type: 'ec-3', hdlr: 'soun', samplerate: 48000, description: dec3 });
    const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
    file.write(stream);

    const parsed = createFile();
    const onReady = vi.fn();
    parsed.onReady = onReady;
    parsed.appendBuffer(MP4BoxBuffer.fromArrayBuffer(stream.buffer, 0));
    parsed.flush();

    expect(onReady).toHaveBeenCalledOnce();
    expect(onReady.mock.calls[0][0].audioTracks[0].audio.channel_count).toBe(6);
    expect(parsed.getInfo().audioTracks[0].audio.channel_count).toBe(6);
    const entry = parsed.moov.traks[0].mdia.minf.stbl.stsd.entries[0] as ec_3SampleEntry;
    expect(entry.getChannelCount()).toBe(6);
    expect(entry.channel_count).toBe(2);
    const rewritten = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
    parsed.write(rewritten);
    expect(new Uint8Array(rewritten.buffer)).toEqual(new Uint8Array(stream.buffer));
  });
});
