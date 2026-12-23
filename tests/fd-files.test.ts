import { Log } from '../entries/all';
import { getFilePath, loadAndGetInfo } from './common';

// File delivery (FEC) files from the conformance suite. They are not listed in
// files.json, so the conformance tests skip them. Their hint tracks have no
// stts box, and their iloc locates FEC repair items that have no infe.
describe('File delivery files', () => {
  beforeEach(() => {
    vi.spyOn(Log, 'warn').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test.for(['mbms-fec.iso3', 'compact-no-code-fec-1.iso3', 'compact-no-code-fec-2.iso3'])(
    'loads %s',
    async testName => {
      const { testFile } = getFilePath('isobmff', testName);
      const { info, mp4 } = await loadAndGetInfo(testFile, true);

      expect(info.tracks.length).toBeGreaterThan(0);
      for (const trak of mp4.moov.traks) {
        expect(trak.samples.length).toBe(trak.mdia.minf.stbl.stsz.sample_sizes.length);
        for (const sample of trak.samples) {
          expect(sample.dts).toBe(0);
          expect(sample.duration).not.toBeNaN();
        }
      }
    },
  );

  it('keeps the items that have an infe', async () => {
    const { testFile } = getFilePath('isobmff', 'mbms-fec.iso3');
    const { mp4 } = await loadAndGetInfo(testFile, true);

    expect(Object.keys(mp4.items)).toEqual(['1', '3']);
    expect(mp4.items[1].name).toBe('file1.jpg');
    expect(mp4.items[1].size).toBe(1085186);
    expect(mp4.items[3].size).toBe(1479841);
  });
});
