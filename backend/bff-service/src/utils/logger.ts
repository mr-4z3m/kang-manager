import dayjs from 'dayjs';
import pino from 'pino';
import config from '../config';

const logger = pino({
  level: config.logLevel,
  timestamp: () => `,"time":"${dayjs().format()}"`,
  messageKey: 'message',
  base: {
    service: 'bff-service',
  },
  formatters: {
    level: (label) => {
      return { level: label };
    },
  },
});

export default logger;
