import {
  DeleteItemCommand,
  GetItemCommand,
  QueryCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';

import { dynamoDb } from '../../../services/aws/dynamoDb';
import {
  clearSlackChannelOverrideCache,
  deleteSlackChannelOverride,
  getAllSlackChannelOverrides,
  getSlackChannelOverrideByServiceName,
  normalizeChannelName,
  upsertSlackChannelOverride,
} from '../index';

describe('slackChannelOverride resource', () => {
  let sendSpy: jest.SpyInstance;

  beforeEach(() => {
    clearSlackChannelOverrideCache();
    sendSpy = jest.spyOn(dynamoDb, 'send');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('normalizeChannelName', () => {
    it('strips leading hashes and trims whitespace', () => {
      expect(normalizeChannelName('  #broken-service  ')).toBe('broken-service');
      expect(normalizeChannelName('##alerts')).toBe('alerts');
      expect(normalizeChannelName('plain-channel')).toBe('plain-channel');
    });
  });

  describe('getSlackChannelOverrideByServiceName', () => {
    it('returns undefined without calling DynamoDB when serviceName is empty', async () => {
      const result = await getSlackChannelOverrideByServiceName('');
      expect(result).toBeUndefined();
      expect(sendSpy).not.toHaveBeenCalled();
    });

    it('fetches override from DynamoDB and caches hits for 60s', async () => {
      sendSpy.mockResolvedValue({
        Item: {
          pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
          sk: { S: 'SERVICE#payments' },
          serviceName: { S: 'payments' },
          channelName: { S: '#broken-service' },
          createdAt: { S: '2026-01-01T00:00:00.000Z' },
          updatedAt: { S: '2026-01-01T00:00:00.000Z' },
        },
      });

      const first = await getSlackChannelOverrideByServiceName('payments');
      const second = await getSlackChannelOverrideByServiceName('payments');

      expect(first).toBe('broken-service');
      expect(second).toBe('broken-service');
      expect(sendSpy).toHaveBeenCalledTimes(1);
      expect(sendSpy.mock.calls[0][0]).toBeInstanceOf(GetItemCommand);
      expect(sendSpy.mock.calls[0][0].input.Key).toEqual({
        pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
        sk: { S: 'SERVICE#payments' },
      });
    });

    it('caches misses within the TTL and refreshes after TTL expires', async () => {
      const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
      sendSpy.mockResolvedValueOnce({ Item: undefined });

      expect(await getSlackChannelOverrideByServiceName('orders')).toBeUndefined();
      expect(await getSlackChannelOverrideByServiceName('orders')).toBeUndefined();
      expect(sendSpy).toHaveBeenCalledTimes(1);

      // Advance past 60s TTL
      nowSpy.mockReturnValue(1_060_001);
      sendSpy.mockResolvedValueOnce({
        Item: {
          pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
          sk: { S: 'SERVICE#orders' },
          serviceName: { S: 'orders' },
          channelName: { S: 'orders-alerts' },
          createdAt: { S: '2026-01-01T00:00:00.000Z' },
          updatedAt: { S: '2026-01-01T00:00:00.000Z' },
        },
      });

      expect(await getSlackChannelOverrideByServiceName('orders')).toBe('orders-alerts');
      expect(sendSpy).toHaveBeenCalledTimes(2);
    });

    it('returns undefined on DynamoDB error without caching the failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      sendSpy.mockRejectedValueOnce(new Error('DynamoDB unavailable'));

      expect(await getSlackChannelOverrideByServiceName('billing')).toBeUndefined();
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);

      sendSpy.mockResolvedValueOnce({
        Item: {
          pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
          sk: { S: 'SERVICE#billing' },
          serviceName: { S: 'billing' },
          channelName: { S: 'billing-alerts' },
          createdAt: { S: '2026-01-01T00:00:00.000Z' },
          updatedAt: { S: '2026-01-01T00:00:00.000Z' },
        },
      });

      expect(await getSlackChannelOverrideByServiceName('billing')).toBe('billing-alerts');
      expect(sendSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('upsertSlackChannelOverride', () => {
    it('normalizes channelName, upserts in DynamoDB, and updates cache', async () => {
      sendSpy.mockResolvedValueOnce({
        Attributes: {
          pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
          sk: { S: 'SERVICE#auth' },
          serviceName: { S: 'auth' },
          channelName: { S: 'auth-errors' },
          createdAt: { S: '2026-01-01T00:00:00.000Z' },
          updatedAt: { S: '2026-01-02T00:00:00.000Z' },
        },
      });

      const result = await upsertSlackChannelOverride({
        serviceName: 'auth',
        channelName: ' #auth-errors ',
      });

      expect(result).toEqual({
        serviceName: 'auth',
        channelName: 'auth-errors',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(sendSpy.mock.calls[0][0]).toBeInstanceOf(UpdateItemCommand);
      expect(sendSpy.mock.calls[0][0].input.ExpressionAttributeValues[':channelName']).toEqual({
        S: 'auth-errors',
      });

      // Should now be served from cache without calling DynamoDB again
      expect(await getSlackChannelOverrideByServiceName('auth')).toBe('auth-errors');
      expect(sendSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('getAllSlackChannelOverrides', () => {
    it('queries all overrides under SLACK_CHANNEL_OVERRIDE pk', async () => {
      sendSpy.mockResolvedValueOnce({
        Items: [
          {
            pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
            sk: { S: 'SERVICE#svc-a' },
            serviceName: { S: 'svc-a' },
            channelName: { S: 'chan-a' },
            createdAt: { S: '2026-01-01T00:00:00.000Z' },
            updatedAt: { S: '2026-01-01T00:00:00.000Z' },
          },
        ],
      });

      const result = await getAllSlackChannelOverrides();

      expect(sendSpy.mock.calls[0][0]).toBeInstanceOf(QueryCommand);
      expect(result).toEqual([
        {
          serviceName: 'svc-a',
          channelName: 'chan-a',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ]);
    });
  });

  describe('deleteSlackChannelOverride', () => {
    it('deletes item from DynamoDB and evicts cache entry', async () => {
      sendSpy.mockResolvedValueOnce({});

      await deleteSlackChannelOverride('svc-a');

      expect(sendSpy.mock.calls[0][0]).toBeInstanceOf(DeleteItemCommand);
      expect(sendSpy.mock.calls[0][0].input.Key).toEqual({
        pk: { S: 'SLACK_CHANNEL_OVERRIDE' },
        sk: { S: 'SERVICE#svc-a' },
      });
    });
  });
});
