import { DataStream } from '../entries/all';

function streamOf(...bytes: Array<number>) {
  return new DataStream(new Uint8Array(bytes).buffer);
}

describe('DataStream.readStruct', () => {
  test('reads fields that are 0 or an empty string', () => {
    const stream = streamOf(0, 0, 5, 0, 7);
    expect(
      stream.readStruct([
        ['zero', 'uint8'],
        ['value', 'uint16'],
        ['name', 'cstring'],
        ['last', 'uint8'],
      ]),
    ).toEqual({ zero: 0, value: 5, name: '', last: 7 });
    expect(stream.getPosition()).toBe(5);
  });

  test('reads back what writeStruct wrote', () => {
    const definition = [
      ['id', 'uint8'],
      ['items', ['[]', [['flag', 'uint8']], 2]],
    ] as const;
    const struct = { id: 0, items: [{ flag: 0 }, { flag: 1 }] };
    const stream = new DataStream();
    stream.writeStruct(definition, struct as never);
    stream.seek(0);
    expect(stream.readStruct(definition as never)).toEqual(struct);
  });

  test('keeps empty strings in arrays', () => {
    const definition = [['names', ['[]', 'cstring', '*']]] as const;
    expect(streamOf(0x61, 0, 0, 0x62, 0).readStruct(definition as never)).toEqual({
      names: ['a', '', 'b'],
    });
  });

  test('stops at the end of the stream when an element can be read without any bytes', () => {
    const definition = [['items', ['[]', [['name', 'cstring']], '*']]] as const;
    expect(streamOf(0x61, 0, 0, 0x62, 0).readStruct(definition as never)).toEqual({
      items: [{ name: 'a' }, { name: '' }, { name: 'b' }],
    });
  });

  test('stops at the end of the stream when an element has a string of a fixed length', () => {
    const definition = [
      [
        'items',
        [
          '[]',
          [
            ['name', 'cstring'],
            ['code', 'string:2'],
          ],
          '*',
        ],
      ],
    ] as const;
    expect(streamOf(0x61, 0, 0x62, 0x63).readStruct(definition as never)).toEqual({
      items: [{ name: 'a', code: 'bc' }],
    });
  });

  test('reads an empty array when its length field is 0', () => {
    const definition = [
      ['count', 'uint8'],
      ['names', ['[]', 'cstring', 'count']],
      ['next', 'uint8'],
    ] as const;
    expect(streamOf(0, 0x61, 0).readStruct(definition as never)).toEqual({
      count: 0,
      names: [],
      next: 0x61,
    });
  });

  test('reads the rest of the stream as a typed array', () => {
    const definition = [
      ['first', 'uint16'],
      ['rest', ['[]', 'uint16', '*']],
    ] as const;
    expect(streamOf(0, 1, 0, 2, 0, 3).readStruct(definition as never)).toEqual({
      first: 1,
      rest: new Uint16Array([2, 3]),
    });
  });
});

test('Typed array readers leave out an incomplete last element', () => {
  expect(Array.from(streamOf(0, 1, 0, 2, 0).readUint16Array())).toEqual([1, 2]);
});

test('Typed array readers default to the rest of the stream', () => {
  const read = <T>(fn: (stream: DataStream) => T) => {
    const stream = new DataStream(16);
    stream.seek(8);
    return fn(stream);
  };
  expect(read(s => s.readInt16Array())).toHaveLength(4);
  expect(read(s => s.readUint16Array())).toHaveLength(4);
  expect(read(s => s.readInt32Array())).toHaveLength(2);
  expect(read(s => s.readUint32Array())).toHaveLength(2);
  expect(read(s => s.readFloat32Array())).toHaveLength(2);
  expect(read(s => s.readFloat64Array())).toHaveLength(1);
});
