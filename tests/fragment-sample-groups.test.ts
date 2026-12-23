import { createFile } from '../entries/all';
import { moofBox, trafBox } from '../src/boxes/defaults';
import { rollSampleGroupEntry } from '../src/boxes/samplegroups/roll';
import { sbgpBox } from '../src/boxes/sbgp';
import { sgpdBox } from '../src/boxes/sgpd';
import { tfhdBox } from '../src/boxes/tfhd';
import { trunBox } from '../src/boxes/trun';

/** Describes a 'roll' group for each of the given distances */
function createSgpd(distances: Array<number>) {
  const sgpd = new sgpdBox();
  sgpd.grouping_type = 'roll';
  sgpd.version = 1;
  sgpd.default_length = 2;
  sgpd.entries = distances.map(distance => {
    const entry = new rollSampleGroupEntry('roll');
    entry.roll_distance = distance;
    return entry;
  });
  return sgpd;
}

/** Roll distance of each sample of a fragment whose samples have the given group indices */
function resolve(
  indices: Array<number>,
  { track, fragment }: { track?: Array<number>; fragment?: Array<number> },
) {
  const mp4 = createFile();
  const trak = mp4.getTrackById(mp4.addTrack());
  if (track) trak.mdia.minf.stbl.addBox(createSgpd(track));

  const moof = new moofBox();
  const traf = moof.addBox(new trafBox());
  traf.addBox(new tfhdBox()).track_id = trak.tkhd.track_id;
  const trun = traf.addBox(new trunBox());
  trun.sample_count = indices.length;
  if (fragment) traf.addBox(createSgpd(fragment));
  const sbgp = traf.addBox(new sbgpBox());
  sbgp.grouping_type = 'roll';
  sbgp.grouping_type_parameter = 0;
  sbgp.entries = indices.map(index => ({ sample_count: 1, group_description_index: index }));
  mp4.moofs.push(moof);
  mp4.updateSampleLists();

  return trak.samples.map(sample => {
    const group = (
      sample.sample_groups as unknown as Record<string, { description?: rollSampleGroupEntry }>
    )['roll/0'];
    return group.description?.roll_distance;
  });
}

describe('Sample groups of a track fragment', () => {
  test('Indices above 0x10000 refer to the descriptions of the fragment', () => {
    expect(resolve([0x10001, 0x10002, 0x10003], { fragment: [-1, -2, -3] })).toEqual([-1, -2, -3]);
  });

  test('Other indices refer to the descriptions of the track', () => {
    expect(resolve([1, 2, 0], { track: [-1, -2] })).toEqual([-1, -2, undefined]);
  });

  test('Both can be used in the same fragment', () => {
    expect(resolve([2, 0x10002, 1, 0x10001], { track: [-1, -2], fragment: [-11, -12] })).toEqual([
      -2, -12, -1, -11,
    ]);
  });

  test('Small indices still find the descriptions of the fragment when the track has none', () => {
    expect(resolve([1, 2], { fragment: [-1, -2] })).toEqual([-1, -2]);
  });
});
