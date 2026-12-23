import { createFile } from '../entries/all';

function createTrack() {
  const mp4 = createFile();
  const id = mp4.addTrack({ timescale: 10 });
  for (let i = 0; i < 4; i++) {
    const time = 10 * i;
    mp4.addSample(id, new Uint8Array(4), {
      duration: 10,
      dts: time,
      cts: time,
      is_sync: i % 2 === 0,
    });
  }
  return { mp4, trak: mp4.getTrackById(id) };
}

test.each([
  [0, 0],
  [1.5, 1],
  [2.9, 2],
  [3, 3],
  [3.5, 3],
  [100, 3],
])('Seeks at %f s to sample %i without random access points', (time, expected) => {
  const { mp4, trak } = createTrack();
  const info = mp4.seekTrack(time, false, trak);
  expect(trak.nextSample).toBe(expected);
  expect(info.time).toBe(expected);
});

test.each([
  [1.5, 0],
  [2, 2],
  [3.5, 2],
])('Seeks at %f s to the random access point %i', (time, expected) => {
  const { mp4, trak } = createTrack();
  mp4.seekTrack(time, true, trak);
  expect(trak.nextSample).toBe(expected);
});
