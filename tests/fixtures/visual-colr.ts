import { VisualSampleEntry, type AllRegisteredBoxes, type SampleEntry } from 'mp4box';

export function colourOf(entry: SampleEntry): AllRegisteredBoxes['colr'] | undefined {
  if (entry instanceof VisualSampleEntry) return entry.colr;
}

export const absentColour: VisualSampleEntry['colr'] = undefined;

export function colourPrimaries(entry: VisualSampleEntry): number | undefined {
  return entry.colr?.colour_primaries;
}
