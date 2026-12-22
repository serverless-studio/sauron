import { LogFormat } from '@sauron/types';

import { generateMessageBlocks } from '../messageBlocks';

const baseLog: LogFormat = {
  functionName: 'payments-prod-charge',
  serviceName: 'payments',
  link: 'https://example.com/logs',
  logStream: '2026/12/21/[$LATEST]abc',
  timestamp: 1700000000000,
  logEvents: [{ id: '1', timestamp: 1700000000000, message: 'Boom' }],
  eventFilter: '?ERROR',
};

describe('generateMessageBlocks', () => {
  it('starts with the Log Link section when no warningMessage is provided', () => {
    const blocks = generateMessageBlocks(baseLog);

    expect(blocks[0]).toEqual({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*<https://example.com/logs|Log Link>*',
      },
    });
  });

  it('prepends a bold warning section with warning emojis on either side above Log Link when warningMessage is provided', () => {
    const blocks = generateMessageBlocks(baseLog, {
      warningMessage: 'Failed to post to overridden channel "#broken-service" (not_in_channel). Falling back to default channel.',
    });

    expect(blocks[0]).toEqual({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: ':warning: *Warning: Failed to post to overridden channel "#broken-service" (not_in_channel). Falling back to default channel.* :warning:',
      },
    });
    expect(blocks[1]).toEqual({ type: 'divider' });
    expect(blocks[2]).toEqual({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*<https://example.com/logs|Log Link>*',
      },
    });
  });
});
