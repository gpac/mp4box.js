import { createFile, DataStream, Endianness, MP4BoxBuffer } from '../entries/all';
import type { emsgBox } from '../src/boxes/emsg';

function hex(value: string) {
  const bytes = new Uint8Array(value.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(value.slice(2 * i, 2 * i + 2), 16);
  return bytes;
}

function roundTrip(bytes: Uint8Array) {
  const mp4 = createFile();
  mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes.slice().buffer, 0));
  mp4.flush();
  const box = mp4.boxes.find(b => b.type === 'emsg') as emsgBox;
  const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
  box.write(stream);
  return { box, written: new Uint8Array(stream.buffer, 0, stream.getPosition()) };
}

describe('emsg', () => {
  it('writes a version 0 box back unchanged', () => {
    const bytes = hex(
      [
        '00000021656d7367', // size 33, 'emsg'
        '00000000', // version 0, flags
        '6100', // scheme_id_uri 'a'
        '6200', // value 'b'
        '000003e8', // timescale 1000
        '00000064', // presentation_time_delta 100
        '00000005', // event_duration
        '00000007', // id
        'ab', // message_data
      ].join(''),
    );
    const { box, written } = roundTrip(bytes);
    expect(box.presentation_time_delta).toBe(100);
    expect(written).toEqual(bytes);
  });

  it('writes a version 1 box back unchanged', () => {
    const bytes = hex(
      [
        '00000025656d7367', // size 37, 'emsg'
        '01000000', // version 1, flags
        '000003e8', // timescale 1000
        '0000000100000002', // presentation_time 2^32 + 2
        '00000005', // event_duration
        '00000007', // id
        '6100', // scheme_id_uri 'a'
        '6200', // value 'b'
        'ab', // message_data
      ].join(''),
    );
    const { box, written } = roundTrip(bytes);
    expect(box.presentation_time).toBe(2 ** 32 + 2);
    expect(written).toEqual(bytes);
  });
});
