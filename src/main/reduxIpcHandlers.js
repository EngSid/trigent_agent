const { ipcMain } = require('electron');
const Store = require('./Store'); // Assuming you have a Store module to manage persisted state
const { logger } = require('./logger');

let ipcInitialized = false;

function initReduxIPC() {
  if (ipcInitialized) {
    logger.info('Redux IPC already initialized.');
    return;
  }
  ipcInitialized = true;

// Handle setting store values
ipcMain.handle('setStoreValue', async (event, { key, state }) => {
  try {
    await Store.set(key, state);
    return { success: true };
  } catch (error) {
    logger.error('Failed to set store value:', error);
    event.reply('setStoreValue-fail', error.toString());
  }
});

// Handle getting store values
ipcMain.handle('getStoreValue', async (event, key) => {
  try {
    const state = await Store.get(key);
    return { success: true, state };
  } catch (error) {
    logger.error('Failed to get store value:', error);
    event.reply('getStoreValue-fail', error.toString());
  }
});
}

module.exports = {initReduxIPC};