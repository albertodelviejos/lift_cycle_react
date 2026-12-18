const NativeEnvironment = require('jest-expo/src/preset/nativeEnvironment');

/**
 * In Jest, Expo installs its native-backed `fetch`, whose native side is stubbed. These checks talk
 * to the real backend, so they get Node's own fetch as `__NODE_FETCH__`.
 */
module.exports = class RealNetworkEnvironment extends NativeEnvironment {
  constructor(config, context) {
    super(config, context);
    this.global.__NODE_FETCH__ = globalThis.fetch.bind(globalThis);
  }
};
