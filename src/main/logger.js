const winston = require('winston');
const util = require('util');
const { app, ipcMain } = require('electron');
const path = require('path');

// Combine message and splat for proper formatting
const combineMessageAndSplat = () => ({
  transform(info) {
    const { [Symbol.for('splat')]: args = [], message } = info;
    info.message = util.format(message, ...args);
    return info;
  },
});

// Create the logger instance
const createLogger = () => winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    combineMessageAndSplat(),
    winston.format.printf((info) => `${info.timestamp} ${info.level}: ${info.message}`),
  ),
});

// Create the renderer logger instance
const createRendererLogger = () => winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    combineMessageAndSplat(),
    winston.format.printf((info) => `${info.timestamp} ${info.level}: ${info.message}`),
  ),
});

// Determine log directory path
const logDirPath = app.isPackaged ? app.getPath('logs') : './logs';

// Initialize the main logger
const logger = createLogger();
logger.add(new winston.transports.File({
  level: 'debug',
  filename: path.join(logDirPath, 'main.log'),
  options: { flags: 'a' },
}));

// In development, also log to the console
if (!app.isPackaged) {
  logger.add(new winston.transports.Console());
}

// Initialize the renderer logger
const rendererLogger = createRendererLogger();
rendererLogger.add(new winston.transports.File({
  level: 'debug',
  filename: path.join(logDirPath, 'renderer.log'),
  options: { flags: 'a' },
}));

// In development, also log to the console
if (!app.isPackaged) {
  rendererLogger.add(new winston.transports.Console());
}

// Handle IPC events
ipcMain.on('log-info', (_event, message) => {
  rendererLogger.info(message);
});

ipcMain.on('log-error', (_event, message) => {
  rendererLogger.error(message);
});

ipcMain.on('log-warn', (_event, message) => {
  rendererLogger.warn(message);
});

module.exports = { logger, rendererLogger };