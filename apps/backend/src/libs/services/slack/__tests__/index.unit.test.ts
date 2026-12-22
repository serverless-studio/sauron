import { WebClient } from '@slack/web-api';
import { LogFormat } from '@sauron/types';

jest.mock('@slack/web-api', () => {
  const postMessage = jest.fn();
  return {
    WebClient: jest.fn().mockImplementation(() => ({
      chat: {
        postMessage,
      },
    })),
  };
});

jest.mock('../../../resources/slackChannelOverride', () => ({
  getSlackChannelOverrideByServiceName: jest.fn(),
}));

import { getSlackChannelOverrideByServiceName } from '../../../resources/slackChannelOverride';
import { postToErrorsChannel, postToWarningChannel } from '../index';

const mockPostMessage = (WebClient as unknown as jest.Mock).mock.results[0]
  .value.chat.postMessage as jest.Mock;
const mockGetOverride = getSlackChannelOverrideByServiceName as jest.Mock;

const baseLog: LogFormat = {
  functionName: 'payments-dev-charge',
  serviceName: 'payments',
  link: 'https://example.com/logs',
  logStream: '2026/12/21/[$LATEST]abc',
  timestamp: 1700000000000,
  logEvents: [{ id: '1', timestamp: 1700000000000, message: 'Boom' }],
  eventFilter: '?ERROR',
};

describe('slack service', () => {
  beforeEach(() => {
    mockPostMessage.mockReset();
    mockGetOverride.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('posts to the default errors channel when no override is configured', async () => {
    mockGetOverride.mockResolvedValue(undefined);
    mockPostMessage.mockResolvedValue({ ok: true });

    await postToErrorsChannel(baseLog);

    expect(mockGetOverride).toHaveBeenCalledWith('payments');
    expect(mockPostMessage).toHaveBeenCalledTimes(1);
    expect(mockPostMessage.mock.calls[0][0].channel).toBe('sauron-dev-errors');
    expect(mockPostMessage.mock.calls[0][0].blocks[0].text.text).toContain('Log Link');
  });

  it('posts to the overridden channel when an override exists', async () => {
    mockGetOverride.mockResolvedValue('broken-service');
    mockPostMessage.mockResolvedValue({ ok: true });

    await postToErrorsChannel(baseLog);

    expect(mockPostMessage).toHaveBeenCalledTimes(1);
    expect(mockPostMessage.mock.calls[0][0].channel).toBe('broken-service');
    expect(mockPostMessage.mock.calls[0][0].blocks[0].text.text).toContain('Log Link');
  });

  it('falls back to the default channel with a warning banner when posting to the overridden channel fails', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGetOverride.mockResolvedValue('broken-service');
    mockPostMessage
      .mockRejectedValueOnce({ data: { error: 'not_in_channel' } })
      .mockResolvedValueOnce({ ok: true });

    await postToErrorsChannel(baseLog);

    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    expect(mockPostMessage).toHaveBeenCalledTimes(2);
    expect(mockPostMessage.mock.calls[0][0].channel).toBe('broken-service');
    expect(mockPostMessage.mock.calls[1][0].channel).toBe('sauron-dev-errors');
    expect(mockPostMessage.mock.calls[1][0].blocks[0].text.text).toBe(
      ':warning: *Warning: Failed to post to overridden channel "#broken-service" (not_in_channel). Falling back to default channel.* :warning:',
    );
    expect(mockPostMessage.mock.calls[1][0].blocks[2].text.text).toContain('Log Link');
  });

  it('skips override lookup when serviceName is empty', async () => {
    mockPostMessage.mockResolvedValue({ ok: true });

    await postToWarningChannel({ ...baseLog, serviceName: '' });

    expect(mockGetOverride).not.toHaveBeenCalled();
    expect(mockPostMessage).toHaveBeenCalledTimes(1);
    expect(mockPostMessage.mock.calls[0][0].channel).toBe('sauron-dev-warnings');
  });
});
