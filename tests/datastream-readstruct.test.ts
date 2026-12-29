import { DataStream } from '../entries/all';

describe('DataStream.readStruct', () => {
  it('keeps fields whose value is zero', () => {
    const stream = new DataStream(
      new Uint8Array([0, 0, 0, 0, 0, 2]).buffer,
    );
    const struct = stream.readStruct([
      ['flags', 'uint32'],
      ['count', 'uint16'],
    ]);
    expect(struct).toEqual({ flags: 0, count: 2 });
    expect(stream.getPosition()).toBe(6);
  });

  it('keeps a zero first field and an empty string field', () => {
    const stream = new DataStream(new Uint8Array([0, 0, 7]).buffer);
    const struct = stream.readStruct([
      ['version', 'uint8'],
      ['name', 'cstring'],
      ['tail', 'uint8'],
    ]);
    expect(struct).toEqual({ version: 0, name: '', tail: 7 });
    expect(stream.getPosition()).toBe(3);
  });
});
