import { createFile, type ISOFile } from '../entries/all';
import { moofBox, trafBox } from '../src/boxes/defaults';
import { stssBox } from '../src/boxes/stss';
import { subsBox } from '../src/boxes/subs';
import { tfhdBox } from '../src/boxes/tfhd';
import { trunBox } from '../src/boxes/trun';
import { TRUN_FLAGS_SIZE } from '../src/constants';

// one entry per sample_delta, its single sub-sample size names the entry
// the entries listed in empty have no sub-samples
function createSubs(deltas: Array<number>, empty: Array<number> = []) {
  const subs = new subsBox();
  subs.entries = deltas.map((sample_delta, i) => ({
    size: 0,
    sample_delta,
    subsamples: empty.includes(i)
      ? []
      : [{ size: 100 + i, priority: 0, discardable: 0, codec_specific_parameters: 0 }],
  }));
  return subs;
}

function subsampleSizes(mp4: ISOFile, trackId: number) {
  return mp4
    .getTrackById(trackId)
    .samples.map(sample => sample.subsamples?.map(subsample => subsample.size));
}

function createMovie(count: number, subs: subsBox, syncSamples?: Array<number>) {
  const mp4 = createFile();
  const trackId = mp4.addTrack({ timescale: 1000 });
  const trak = mp4.getTrackById(trackId);
  const stbl = trak.mdia.minf.stbl;
  stbl.stts.sample_counts = [count];
  stbl.stts.sample_deltas = [10];
  stbl.stsc.first_chunk = [1];
  stbl.stsc.samples_per_chunk = [count];
  stbl.stsc.sample_description_index = [1];
  stbl.stco.chunk_offsets = [0];
  stbl.stsz.sample_sizes = new Array(count).fill(10);
  if (syncSamples) stbl.addBox(new stssBox()).sample_numbers = syncSamples;
  stbl.addBox(subs);
  mp4.buildTrakSampleLists(trak);
  return { mp4, trackId };
}

function createFragmentedMovie() {
  const mp4 = createFile();
  const trackId = mp4.addTrack({ timescale: 1000 });
  return { mp4, trackId };
}

function appendFragment(mp4: ISOFile, trackId: number, count: number, subs?: subsBox) {
  const moof = new moofBox();
  const traf = moof.addBox(new trafBox());
  traf.addBox(new tfhdBox()).track_id = trackId;
  const trun = traf.addBox(new trunBox());
  trun.flags = TRUN_FLAGS_SIZE;
  trun.sample_count = count;
  trun.sample_size = new Array(count).fill(10);
  if (subs) traf.addBox(subs);
  mp4.moofs.push(moof);
  mp4.updateSampleLists();
}

describe('Sub-sample information in the sample table', () => {
  test('Numbers samples from 1', () => {
    const { mp4, trackId } = createMovie(4, createSubs([2, 2]));
    expect(subsampleSizes(mp4, trackId)).toEqual([undefined, [100], undefined, [101]]);
  });

  test('Stops after the last entry when the track has sync samples', () => {
    const { mp4, trackId } = createMovie(4, createSubs([1, 2]), [1, 3]);
    expect(subsampleSizes(mp4, trackId)).toEqual([[100], undefined, [101], undefined]);
  });

  test('Reads a first sample_delta of 0 as 1', () => {
    const { mp4, trackId } = createMovie(3, createSubs([0, 1, 1]));
    expect(subsampleSizes(mp4, trackId)).toEqual([[100], [101], [102]]);
  });

  test('Keeps the first entry when two entries name the same sample', () => {
    // the first entry for sample 1 has no sub-samples and still wins
    const { mp4, trackId } = createMovie(3, createSubs([1, 0, 2], [0]));
    expect(subsampleSizes(mp4, trackId)).toEqual([[], undefined, [102]]);
  });
});

describe('Sub-sample information in track fragments', () => {
  test('Numbers samples from 1 in each track fragment', () => {
    const { mp4, trackId } = createFragmentedMovie();
    appendFragment(mp4, trackId, 3, createSubs([1, 1, 1]));
    appendFragment(mp4, trackId, 3, createSubs([2]));
    expect(subsampleSizes(mp4, trackId)).toEqual([
      [100],
      [101],
      [102],
      undefined,
      [100],
      undefined,
    ]);
  });

  test('Keeps the first entry when two entries name the same sample', () => {
    const { mp4, trackId } = createFragmentedMovie();
    // the first entry for sample 1 has no sub-samples and still wins
    appendFragment(mp4, trackId, 2, createSubs([1, 0, 1], [0]));
    expect(subsampleSizes(mp4, trackId)).toEqual([[], [102]]);
  });

  test('Ignores entries that name no sample of the track fragment', () => {
    const { mp4, trackId } = createFragmentedMovie();
    appendFragment(mp4, trackId, 2);
    appendFragment(mp4, trackId, 2, createSubs([0, 3]));
    expect(subsampleSizes(mp4, trackId)).toEqual([undefined, undefined, undefined, undefined]);
  });
});
