import { createFile, DataStream, MP4BoxBuffer } from '../entries/all';

const CHUNK_SIZE = 1024;

// ftyp and moov first, then one mdat that spans several chunks
function createProgressiveFile(mdatDataSize: number) {
  const mp4 = createFile();
  mp4.init();
  const output = new DataStream();
  mp4.write(output);
  output.writeUint32(8 + mdatDataSize);
  output.writeString('mdat');
  output.writeUint8Array(new Uint8Array(mdatDataSize));
  return output.buffer;
}

// Loads the file the way the README shows: each request starts where appendBuffer said
function followReturnedOffsets(file: ArrayBuffer, keepMdatData: boolean) {
  const mp4 = createFile(keepMdatData);
  const offsets: Array<number> = [];
  let offset = 0;
  while (offset < file.byteLength && offsets.length < 20) {
    const chunk = file.slice(offset, offset + CHUNK_SIZE);
    offset = mp4.appendBuffer(MP4BoxBuffer.fromArrayBuffer(chunk, offset));
    offsets.push(offset);
  }
  return offsets;
}

describe('appendBuffer next offset inside an mdat', () => {
  const file = createProgressiveFile(5 * CHUNK_SIZE);
  const expected = [1024, 2048, 3072, 4096, 5120, file.byteLength];

  it('advances past the data already appended when mdat data is discarded', () => {
    expect(followReturnedOffsets(file, false)).toEqual(expected);
  });

  it('advances past the data already appended when mdat data is kept', () => {
    expect(followReturnedOffsets(file, true)).toEqual(expected);
  });
});
