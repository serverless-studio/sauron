import { SlackChannelOverrideDTO } from '@sauron/types';
import { upsertSlackChannelOverride } from '../../../../../libs/resources/slackChannelOverride';
import { corsResponse } from '../../../../../libs/helpers/api/responses';
import { middyfy } from '../../../../../libs/lambda';
import { schema } from './schema';

const handler = async (event) => {
  const {
    pathParameters: {
      serviceName,
    },
  } = event;

  const {
    channelName,
  } = event.body as Pick<SlackChannelOverrideDTO, 'channelName'>;

  const override = await upsertSlackChannelOverride({
    serviceName: decodeURIComponent(serviceName),
    channelName,
  });

  return corsResponse(200, {
    data: override,
  });
};

export const main = middyfy(handler, schema);
