const { logger } = require('./logger');

let store;
// import Store from 'electron-store';
/**
 * using dynamic imports here for electron-store, fix refering to https://tinyurl.com/2p8x52at
 * electron-store is an ESM only library. We will transition towards ESM-only in the future.
 */
const initStore = import('electron-store').then(Store => {
  store = new Store.default();
}).catch(error => {
  logger.error('Failed to initialize ElectronStore:', error);
});
// const store1 = new Store();


module.exports = {
  set: async (key, value) => {
    await initStore;
    if (value === undefined) {
      throw new TypeError('Use `delete()` to clear values');
    }
    // console.log(`Setting key: ${key} with value:`, value);
    store.set(key, value);
  },
  get: async (key) => {
    await initStore;
    logger.info(`Getting value for key: ${key}`);
    return store.get(key);
  },
  delete: async (key) => {
    await initStore;
    logger.info(`Deleting key: ${key} from Electron store.`);
    store.delete(key);
  },
  clear: async () => {
    await initStore;
    logger.info('Clearing all store values');
    store.clear();
  },
};
