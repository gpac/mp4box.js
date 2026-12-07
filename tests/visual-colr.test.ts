import ts from 'typescript';
import {
  BoxParser,
  createFile,
  DataStream,
  Endianness,
  MP4BoxBuffer,
  VisualSampleEntry,
} from '../entries/all';

function parseVisualEntry(type: string, primaries: Array<number>) {
  const entrySize = 86 + 19 * primaries.length;
  const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
  stream.writeUint32(16 + entrySize);
  stream.writeString('stsd');
  stream.writeUint32(0);
  stream.writeUint32(1);
  stream.writeUint32(entrySize);
  stream.writeString(type);
  stream.writeUint8Array(new Uint8Array(78)); // SampleEntry and VisualSampleEntry fields
  for (const colourPrimaries of primaries) {
    stream.writeUint32(19);
    stream.writeString('colr');
    stream.writeString('nclx');
    stream.writeUint16(colourPrimaries);
    stream.writeUint16(16);
    stream.writeUint16(9);
    stream.writeUint8(0x80);
  }

  const mp4 = createFile();
  mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(stream.buffer, 0));
  mp4.flush();
  const entry = mp4.getBox('stsd').entries[0];
  if (!(entry instanceof VisualSampleEntry)) throw new Error('Expected a visual sample entry');
  return entry;
}

describe('visual sample entry colour information', () => {
  it('exposes optional colr through the public package types', () => {
    const program = ts.createProgram(['tests/fixtures/visual-colr.ts'], {
      noEmit: true,
      strict: true,
      skipLibCheck: true,
      module: ts.ModuleKind.NodeNext,
      target: ts.ScriptTarget.ES2022,
    });
    const diagnostics = ts
      .getPreEmitDiagnostics(program)
      .map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    expect(diagnostics).toEqual([]);
  });

  it.for(['avc1', 'avc3', 'hvc1', 'vp09'])('exposes parsed colr on %s', type => {
    const entry = parseVisualEntry(type, [9]);
    expect(entry.colr).toBe(entry.boxes[0]);
    expect(entry.colr).toBeInstanceOf(BoxParser.box.colr);
    expect(entry.colr).toMatchObject({
      colour_type: 'nclx',
      colour_primaries: 9,
      transfer_characteristics: 16,
      matrix_coefficients: 9,
      full_range_flag: 1,
    });
  });

  it('leaves colr absent when no colour box is present', () => {
    expect(parseVisualEntry('avc1', []).colr).toBeUndefined();
  });

  it('keeps the first colr and retains duplicate boxes in order', () => {
    const entry = parseVisualEntry('avc1', [9, 1]);
    expect(entry.colr).toBe(entry.boxes[0]);
    expect(entry.colr.colour_primaries).toBe(9);
    expect(entry.boxes).toHaveLength(2);
    expect(entry.boxes[1]).toMatchObject({ colour_primaries: 1 });
  });

  it('preserves the plural colrs collection on hev1', () => {
    const entry = parseVisualEntry('hev1', [9, 1]);
    expect(entry.colr).toBeUndefined();
    if (!(entry instanceof BoxParser.sampleEntry.hev1)) throw new Error('Expected hev1');
    expect(entry.colrs).toEqual(entry.boxes);
    expect(entry.colrs.map(colr => colr.colour_primaries)).toEqual([9, 1]);
  });
});
