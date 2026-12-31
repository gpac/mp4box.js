import { Log } from '../entries/all';

describe('Log.setLogLevel', () => {
  afterEach(() => {
    Log.setLogLevel(Log.error);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('leaves a console without debug untouched while quiet', () => {
    const output = { log: vi.fn() };
    vi.stubGlobal('console', output);
    Log.setLogLevel(Log.quiet);
    Log.debug('test');
    expect(output).not.toHaveProperty('debug');
    expect(output.log).not.toHaveBeenCalled();
  });

  it('silences all console levels and lets the caller turn errors back on', () => {
    const debug = vi.spyOn(console, 'debug').mockReturnValue(undefined);
    const info = vi.spyOn(console, 'info').mockReturnValue(undefined);
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    const error = vi.spyOn(console, 'error').mockReturnValue(undefined);

    Log.setLogLevel(Log.quiet);
    Log.debug('test');
    Log.info('test');
    Log.warn('test');
    Log.error('test', 'muted');
    expect(debug).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();

    Log.setLogLevel(Log.error);
    Log.warn('test');
    Log.error('test', 'visible');
    expect(warn).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.any(String), '[test]', 'visible');
  });
});
