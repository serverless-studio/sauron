import {
  AttributeValue,
  DeleteItemCommand,
  GetItemCommand,
  QueryCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';

import { SlackChannelOverrideDTO } from '@sauron/types';
import { dynamoDb } from '../../services/aws/dynamoDb';
import { ENV, SERVICE_NAME } from '../../../../env';
import { SlackChannelOverrideModel } from './model';

const TABLE_NAME = `${ENV}_${SERVICE_NAME}`;
const PK_VALUE = 'SLACK_CHANNEL_OVERRIDE';
const SK_PREFIX = 'SERVICE#';
const CACHE_TTL_MS = 60_000;

interface CacheEntry {
  channelName: string | undefined;
  expiresAt: number;
}

const overrideCache = new Map<string, CacheEntry>();

export const clearSlackChannelOverrideCache = () => {
  overrideCache.clear();
};

export const normalizeChannelName = (channelName: string) =>
  channelName.trim().replace(/^#+/, '').trim();

const parseDynamoItem = (
  item: Record<string, AttributeValue>,
): SlackChannelOverrideDTO => {
  const jsonItem = unmarshall(item) as unknown as SlackChannelOverrideModel;
  const serviceName = jsonItem.serviceName || jsonItem.sk.slice(SK_PREFIX.length);

  return {
    serviceName,
    channelName: jsonItem.channelName,
    createdAt: jsonItem.createdAt,
    updatedAt: jsonItem.updatedAt,
  };
};

export const getSlackChannelOverrideByServiceName = async (
  serviceName: string,
): Promise<string | undefined> => {
  if (!serviceName) {
    return undefined;
  }

  const now = Date.now();
  const cached = overrideCache.get(serviceName);
  if (cached && cached.expiresAt > now) {
    return cached.channelName;
  }

  try {
    const input = new GetItemCommand({
      TableName: TABLE_NAME,
      Key: {
        pk: { S: PK_VALUE },
        sk: { S: `${SK_PREFIX}${serviceName}` },
      },
    });

    const result = await dynamoDb.send(input);
    const channelName = result?.Item
      ? normalizeChannelName(parseDynamoItem(result.Item).channelName) || undefined
      : undefined;

    overrideCache.set(serviceName, {
      channelName,
      expiresAt: now + CACHE_TTL_MS,
    });

    return channelName;
  } catch (error) {
    console.error(
      `Failed to fetch Slack channel override for service "${serviceName}":`,
      error,
    );
    return undefined;
  }
};

export const upsertSlackChannelOverride = async ({
  serviceName,
  channelName,
}: {
  serviceName: string;
  channelName: string;
}): Promise<SlackChannelOverrideDTO> => {
  const normalizedChannelName = normalizeChannelName(channelName);
  const nowIso = new Date().toISOString();

  const input = new UpdateItemCommand({
    TableName: TABLE_NAME,
    Key: {
      pk: { S: PK_VALUE },
      sk: { S: `${SK_PREFIX}${serviceName}` },
    },
    UpdateExpression:
      'SET serviceName = :serviceName, channelName = :channelName, updatedAt = :now, createdAt = if_not_exists(createdAt, :now)',
    ExpressionAttributeValues: {
      ':serviceName': { S: serviceName },
      ':channelName': { S: normalizedChannelName },
      ':now': { S: nowIso },
    },
    ReturnValues: 'ALL_NEW',
  });

  const result = await dynamoDb.send(input);

  overrideCache.set(serviceName, {
    channelName: normalizedChannelName,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return parseDynamoItem(result.Attributes as Record<string, AttributeValue>);
};

export const getAllSlackChannelOverrides = async (): Promise<
  SlackChannelOverrideDTO[]
> => {
  const input = new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: {
      ':pk': { S: PK_VALUE },
    },
  });

  const result = await dynamoDb.send(input);

  if (!result?.Items?.length) {
    return [];
  }

  return result.Items.map(parseDynamoItem);
};

export const deleteSlackChannelOverride = async (
  serviceName: string,
): Promise<void> => {
  const input = new DeleteItemCommand({
    TableName: TABLE_NAME,
    Key: {
      pk: { S: PK_VALUE },
      sk: { S: `${SK_PREFIX}${serviceName}` },
    },
  });

  await dynamoDb.send(input);
  overrideCache.delete(serviceName);
};
