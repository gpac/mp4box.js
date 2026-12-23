import { DataStream, MP4BoxBuffer, MPEG4DescriptorParser, MultiBufferStream } from '../entries/all';
import type { esdsBox } from '../src/boxes/esds';
import { mp4aSampleEntry } from '../src/boxes/sampleentries/sampleentry';
import type { ES_Descriptor } from '../src/descriptor';
import { parseOneBox } from '../src/parser';

const DECODER_CONFIG = [
  ...[0x04, 17], // DecoderConfigDescriptor
  ...[0x40, 0x15], // MPEG-4 audio, audio stream
  ...[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // buffer size and bitrates
  ...[0x05, 2, 0x12, 0x10], // DecoderSpecificInfo: AAC-LC
];
const LANGUAGE = [0x43, 4, 0x65, 0x6e, 0x67, 0]; // a tag the parser has no class for
const SL_CONFIG = [0x06, 1, 2];

const DESCRIPTORS = [...LANGUAGE, ...DECODER_CONFIG, ...SL_CONFIG];
const ES = [0x03, 3 + DESCRIPTORS.length, 0, 1, 0, ...DESCRIPTORS];

test('Reads the descriptors that follow one of an unknown type', () => {
  const stream = new DataStream(new Uint8Array(ES).buffer);
  const esd = new MPEG4DescriptorParser().parseOneDescriptor(stream) as ES_Descriptor;

  expect(esd.descs.map(({ tag }) => tag)).toEqual([0x43, 0x04, 0x06]);
  expect(Array.from(esd.descs[0].data)).toEqual([0x65, 0x6e, 0x67, 0]);
  expect(esd.getOTI()).toBe(0x40);
  expect(esd.getAudioConfig()).toBe(2);
});

test('Finds the codec configuration behind a descriptor of an unknown type', () => {
  const bytes = [0, 0, 0, 12 + ES.length, 0x65, 0x73, 0x64, 0x73, 0, 0, 0, 0, ...ES];
  const buffer = MP4BoxBuffer.fromArrayBuffer(new Uint8Array(bytes).buffer, 0);
  const entry = new mp4aSampleEntry();
  entry.esds = parseOneBox(new MultiBufferStream(buffer), false).box as esdsBox;
  expect(entry.getCodec()).toBe('mp4a.40.2');
});

test.each([
  ['an odd number of padding bytes', [0, 0, 0]],
  ['an unknown descriptor that is cut short', [0x43, 40, 1]],
  ['a known descriptor that is cut short after an unknown one', [...LANGUAGE, 0x06, 0x3a, 2]],
])('Tolerates %s at the end', (_, trailing) => {
  const descriptors = [...DECODER_CONFIG, ...trailing];
  const bytes = [0x03, 3 + descriptors.length, 0, 1, 0, ...descriptors];
  const stream = new DataStream(new Uint8Array(bytes).buffer);
  const esd = new MPEG4DescriptorParser().parseOneDescriptor(stream) as ES_Descriptor;
  expect(esd.getOTI()).toBe(0x40);
  expect(stream.isEof()).toBe(true);
});

test('Stops at the end of the data when a descriptor declares a larger size', () => {
  const bytes = [0x03, 100, 0, 1, 0, ...DECODER_CONFIG];
  const stream = new DataStream(new Uint8Array(bytes).buffer);
  const esd = new MPEG4DescriptorParser().parseOneDescriptor(stream) as ES_Descriptor;
  expect(esd.getOTI()).toBe(0x40);
  expect(stream.isEof()).toBe(true);
});

test('Reads an unknown descriptor with a size that does not fit in 32 bits', () => {
  const stream = new DataStream(new Uint8Array([0x43, 0xff, 0xff, 0xff, 0xff, 0x7f, 1, 2]).buffer);
  expect(new MPEG4DescriptorParser().parseOneDescriptor(stream).tag).toBe(0x43);
});
