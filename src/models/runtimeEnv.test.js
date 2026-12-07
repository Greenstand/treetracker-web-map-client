import {
  getEnv,
  getRuntimeEnvFromProcess,
  RUNTIME_ENV_KEYS,
} from './runtimeEnv';

describe('runtimeEnv', () => {
  afterEach(() => {
    // eslint-disable-next-line no-underscore-dangle -- the global that /api/runtime-env sets
    delete window.__RUNTIME_ENV__;
  });

  it('getEnv returns the runtime value when set', () => {
    // eslint-disable-next-line no-underscore-dangle -- the global that /api/runtime-env sets
    window.__RUNTIME_ENV__ = {
      NEXT_PUBLIC_TILE_SERVER_URL: 'https://runtime.invalid/{s}/',
    };
    expect(getEnv('NEXT_PUBLIC_TILE_SERVER_URL')).toBe(
      'https://runtime.invalid/{s}/',
    );
  });

  it('getEnv falls back to the build-time value without the global', () => {
    expect(getEnv('NEXT_PUBLIC_TILE_SERVER_URL')).toBe(
      process.env.NEXT_PUBLIC_TILE_SERVER_URL,
    );
  });

  it('getEnv falls back when the key is missing or empty', () => {
    // eslint-disable-next-line no-underscore-dangle -- the global that /api/runtime-env sets
    window.__RUNTIME_ENV__ = { NEXT_PUBLIC_TILE_SERVER_SUBDOMAINS: '' };
    expect(getEnv('NEXT_PUBLIC_TILE_SERVER_SUBDOMAINS')).toBe(
      process.env.NEXT_PUBLIC_TILE_SERVER_SUBDOMAINS,
    );
    expect(getEnv('NEXT_PUBLIC_TILE_SERVER_WEBMAP_API')).toBe(
      process.env.NEXT_PUBLIC_TILE_SERVER_WEBMAP_API,
    );
  });

  it('getEnv throws for a non-allowlisted key', () => {
    expect(() => getEnv('NEXT_PUBLIC_API')).toThrow();
  });

  describe('getRuntimeEnvFromProcess', () => {
    const saved = { ...process.env };

    afterEach(() => {
      process.env = { ...saved };
    });

    it('returns only allowlisted keys', () => {
      process.env.NEXT_PUBLIC_TILE_SERVER_URL = 'https://a.invalid/';
      process.env.NEXT_PUBLIC_TILE_SERVER_SUBDOMAINS = 'a,b';
      process.env.NEXT_PUBLIC_TILE_SERVER_WEBMAP_API = 'https://w.invalid/';
      process.env.NEXT_PUBLIC_GA_ID = 'G-TEST123';
      process.env.NEXT_PUBLIC_TIMELINE_ENABLED = 'true';
      process.env.NEXT_PUBLIC_API = 'https://api.invalid/';
      process.env.FAKE_SECRET = 'hunter2';
      const env = getRuntimeEnvFromProcess();
      expect(Object.keys(env).sort()).toEqual([...RUNTIME_ENV_KEYS].sort());
      expect(env.NEXT_PUBLIC_TILE_SERVER_SUBDOMAINS).toBe('a,b');
      expect(env.NEXT_PUBLIC_GA_ID).toBe('G-TEST123');
      expect(JSON.stringify(env)).not.toContain('hunter2');
    });

    it('omits undefined keys', () => {
      delete process.env.NEXT_PUBLIC_TILE_SERVER_WEBMAP_API;
      expect(getRuntimeEnvFromProcess()).not.toHaveProperty(
        'NEXT_PUBLIC_TILE_SERVER_WEBMAP_API',
      );
    });
  });

  describe('isTimelineEnabled', () => {
    const savedBuildTimeValue = process.env.NEXT_PUBLIC_TIMELINE_ENABLED;

    function setBuildTimeValue(value) {
      if (value === undefined) {
        delete process.env.NEXT_PUBLIC_TIMELINE_ENABLED;
      } else {
        process.env.NEXT_PUBLIC_TIMELINE_ENABLED = value;
      }
    }

    // The module reads the build-time value when it loads, so each test loads
    // a new copy with a known value. The shell of a test run can set one.
    async function loadWithBuildTimeValue(value) {
      setBuildTimeValue(value);
      jest.resetModules();
      const runtimeEnv = await import('./runtimeEnv');
      return runtimeEnv.isTimelineEnabled;
    }

    // Sets the global that /api/runtime-env sets in the browser.
    function setRuntimeValue(value) {
      Object.assign(window, {
        __RUNTIME_ENV__: { NEXT_PUBLIC_TIMELINE_ENABLED: value },
      });
    }

    afterEach(() => {
      setBuildTimeValue(savedBuildTimeValue);
    });

    it('is off when no value is set', async () => {
      const isTimelineEnabled = await loadWithBuildTimeValue(undefined);
      expect(isTimelineEnabled()).toBe(false);
    });

    it('is on when the runtime value is exactly "true"', async () => {
      const isTimelineEnabled = await loadWithBuildTimeValue(undefined);
      setRuntimeValue('true');
      expect(isTimelineEnabled()).toBe(true);
    });

    it.each(['false', 'TRUE', '1', 'yes', ' true'])(
      'is off when the runtime value is %p',
      async (value) => {
        const isTimelineEnabled = await loadWithBuildTimeValue(undefined);
        setRuntimeValue(value);
        expect(isTimelineEnabled()).toBe(false);
      },
    );

    it('is on when only the build-time value is "true"', async () => {
      const isTimelineEnabled = await loadWithBuildTimeValue('true');
      expect(isTimelineEnabled()).toBe(true);
    });

    it('is off when the runtime value "false" replaces a build-time "true"', async () => {
      const isTimelineEnabled = await loadWithBuildTimeValue('true');
      setRuntimeValue('false');
      expect(isTimelineEnabled()).toBe(false);
    });
  });
});
