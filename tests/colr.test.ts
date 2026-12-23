import { MP4BoxBuffer, MultiBufferStream } from '../entries/all';
import type { colrBox } from '../src/boxes/colr';
import { parseOneBox } from '../src/parser';

const PROFILE = [1, 2, 3, 4, 5];

function colr(type: string) {
  const header = [0, 0, 0, 12 + PROFILE.length];
  return [...header, ...Array.from('colr' + type, char => char.charCodeAt(0)), ...PROFILE];
}

function parse(bytes: Array<number>) {
  const buffer = MP4BoxBuffer.fromArrayBuffer(new Uint8Array(bytes).buffer, 0);
  const stream = new MultiBufferStream(buffer);
  const { box } = parseOneBox(stream, false);
  return { box: box as colrBox, position: stream.getPosition() };
}

describe.each(['rICC', 'prof'])('colr box of type %s', type => {
  test('reads the ICC profile up to the end of the box', () => {
    const bytes = colr(type);
    const { box, position } = parse([...bytes, ...new Array<number>(8).fill(0xff)]);
    expect(Array.from(box.ICC_profile)).toEqual(PROFILE);
    expect(position).toBe(bytes.length);
  });

  test('parses when nothing follows the box', () => {
    expect(Array.from(parse(colr(type)).box.ICC_profile)).toEqual(PROFILE);
  });
});
