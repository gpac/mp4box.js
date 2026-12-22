import {
  createFile,
  DataStream,
  Endianness,
  Log,
  MP4BoxBuffer,
  type sgpdBox,
} from '../entries/all';
import { getFilePath, loadAndGetInfo } from './common';

function hex(value: string) {
  const bytes = new Uint8Array(value.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(value.slice(2 * i, 2 * i + 2), 16);
  return bytes;
}

function parseSgpd(bytes: Uint8Array) {
  const mp4 = createFile();
  const onError = vi.fn();
  mp4.onError = onError;
  mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes.slice().buffer, 0));
  mp4.flush();
  const sgpd = mp4.boxes.find(b => b.type === 'sgpd') as sgpdBox;
  return { mp4, sgpd, onError };
}

describe('sgpd box', () => {
  beforeEach(() => {
    vi.spyOn(Log, 'warn').mockReturnValue(undefined);
    vi.spyOn(Log, 'info').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stops on unknown entries without a size (version 0, huge entry_count)', () => {
    // size 20, 'sgpd', version 0, grouping_type 'xxxx', entry_count 0xFFFFFFFF
    const { sgpd, onError } = parseSgpd(
      hex('00000014' + '73677064' + '00000000' + '78787878' + 'ffffffff'),
    );

    expect(sgpd.grouping_type).toBe('xxxx');
    expect(sgpd.entries).toEqual([]);
    expect(onError).not.toHaveBeenCalled();
  });

  it('still reads unknown entries when version 1 gives their size', () => {
    // size 32, 'sgpd', version 1, grouping_type 'xxxx', default_length 4, entry_count 2
    const { sgpd } = parseSgpd(
      hex(
        '00000020' +
          '73677064' +
          '01000000' +
          '78787878' +
          '00000004' +
          '00000002' +
          '0102030404030201',
      ),
    );

    expect(sgpd.entries).toHaveLength(2);
    expect(Array.from(sgpd.entries[0].data)).toEqual([1, 2, 3, 4]);
    expect(Array.from(sgpd.entries[1].data)).toEqual([4, 3, 2, 1]);
  });

  it('still reads known entries in version 0', () => {
    // size 24, 'sgpd', version 0, grouping_type 'roll', entry_count 2, roll_distance -1 and 2
    const { sgpd } = parseSgpd(
      hex('00000018' + '73677064' + '00000000' + '726f6c6c' + '00000002' + 'ffff0002'),
    );

    expect(
      sgpd.entries.map(e => (e as unknown as { roll_distance: number }).roll_distance),
    ).toEqual([-1, 2]);
  });

  it.each([
    // sgpd of sample_group_default_desc.mp4 in the MPEG conformance files:
    // default_length 1, default_group_description_index 2, entry_count 2
    [
      'default_length',
      '0000001e' +
        '73677064' +
        '02000000' +
        '6964656e' +
        '00000001' +
        '00000002' +
        '00000002' +
        '0100',
      [[1], [0]],
    ],
    // default_length 0, default_group_description_index 2, entry_count 2, sizes 1 and 2
    [
      'description_length',
      '00000027' +
        '73677064' +
        '02000000' +
        '6964656e' +
        '00000000' +
        '00000002' +
        '00000002' +
        ('00000001' + '01') +
        ('00000002' + '0203'),
      [[1], [2, 3]],
    ],
  ])('reads and writes version 2 entries sized by %s', (_, value, entries) => {
    const bytes = hex(value);
    const { sgpd } = parseSgpd(bytes);

    expect(sgpd.default_group_description_index).toBe(2);
    expect(sgpd.entries.map(e => Array.from(e.data))).toEqual(entries);

    const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
    sgpd.write(stream);
    expect(new Uint8Array(stream.buffer, 0, stream.getPosition())).toEqual(bytes);
  });

  it('gives samples the default group of a version 2 box when there is no sbgp', async () => {
    const { testFile } = getFilePath('isobmff', '01_simple.mp4');
    const { mp4 } = await loadAndGetInfo(testFile, true);
    // default_length 2, default_group_description_index 2, roll_distance -1 and 2
    const { sgpd } = parseSgpd(
      hex(
        '00000020' +
          '73677064' +
          '02000000' +
          '726f6c6c' +
          '00000002' +
          '00000002' +
          '00000002' +
          'ffff0002',
      ),
    );

    const trak = mp4.moov.traks[0];
    trak.mdia.minf.stbl.sgpds.push(sgpd);
    mp4.buildTrakSampleLists(trak);

    expect(trak.samples.length).toBeGreaterThan(0);
    for (const sample of trak.samples)
      expect(sample.sample_groups['roll/0'].description).toBe(sgpd.entries[1]);
  });
});
