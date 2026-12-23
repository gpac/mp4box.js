import { createFile, type ISOFile } from '../entries/all';
import { moofBox, trafBox } from '../src/boxes/defaults';
import { tfdtBox } from '../src/boxes/tfdt';
import { tfhdBox } from '../src/boxes/tfhd';
import { trunBox } from '../src/boxes/trun';
import { TFHD_FLAG_DEFAULT_BASE_IS_MOOF, TRUN_FLAGS_DURATION } from '../src/constants';
import { getFilePath, loadAndGetInfo } from './common';

interface TrafSpec {
  decodeTime?: number;
  /** Sample durations of each track run */
  runs: Array<Array<number>>;
}

function appendMoof(mp4: ISOFile, trackId: number, trafs: Array<TrafSpec>) {
  const moof = new moofBox();
  moof.start = 0;
  for (const { decodeTime, runs } of trafs) {
    const traf = moof.addBox(new trafBox());
    const tfhd = traf.addBox(new tfhdBox());
    tfhd.track_id = trackId;
    tfhd.flags = TFHD_FLAG_DEFAULT_BASE_IS_MOOF;
    if (decodeTime !== undefined) {
      traf.addBox(new tfdtBox()).baseMediaDecodeTime = decodeTime;
    }
    for (const durations of runs) {
      const trun = traf.addBox(new trunBox());
      trun.flags = TRUN_FLAGS_DURATION;
      trun.sample_count = durations.length;
      trun.sample_duration = durations;
    }
  }
  mp4.moofs.push(moof);
  mp4.updateSampleLists();
}

function createTrack() {
  const mp4 = createFile();
  const id = mp4.addTrack();
  return { mp4, id, times: () => mp4.getTrackById(id).samples.map(sample => sample.dts) };
}

describe('Decode times of fragmented samples', () => {
  test('Honours the tfdt of every fragment', () => {
    const { mp4, id, times } = createTrack();
    appendMoof(mp4, id, [{ decodeTime: 100, runs: [[10, 10]] }]);
    appendMoof(mp4, id, [{ decodeTime: 500, runs: [[10, 10]] }]);
    expect(times()).toEqual([100, 110, 500, 510]);
  });

  test('Honours the tfdt of every track fragment in a moof', () => {
    const { mp4, id, times } = createTrack();
    appendMoof(mp4, id, [
      { decodeTime: 0, runs: [[10]] },
      { decodeTime: 50, runs: [[10]] },
    ]);
    expect(times()).toEqual([0, 50]);
  });

  test('Applies the tfdt to the first run only', () => {
    const { mp4, id, times } = createTrack();
    appendMoof(mp4, id, [{ decodeTime: 100, runs: [[], [10, 20], [30, 40]] }]);
    expect(times()).toEqual([100, 110, 130, 160]);
  });

  test('Continues after the previous sample without a tfdt', () => {
    const { mp4, id, times } = createTrack();
    appendMoof(mp4, id, [{ runs: [[10, 10]] }]);
    appendMoof(mp4, id, [{ runs: [[10]] }]);
    expect(times()).toEqual([0, 10, 20]);
  });

  test('Continues after the samples of the moov without a tfdt', async () => {
    const { testFile } = getFilePath('isobmff', '01_simple.mp4');
    const { mp4 } = await loadAndGetInfo(testFile, true);
    const trak = mp4.moov.traks[0];
    const last = trak.samples[trak.samples.length - 1];
    appendMoof(mp4, trak.tkhd.track_id, [{ runs: [[10]] }]);
    expect(trak.samples[trak.samples.length - 1].dts).toBe(last.dts + last.duration);
  });
});
