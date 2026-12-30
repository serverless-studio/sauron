import { deleteSlackChannelOverride } from '../../../../../libs/resources/slackChannelOverride';
import { corsResponse } from '../../../../../libs/helpers/api/responses';
import { middyfy } from '../../../../../libs/lambda';

const handler = async (event) => {
  const {
    pathParameters: {
      serviceName,
    },
  } = event;

  await deleteSlackChannelOverride(decodeURIComponent(serviceName));

  return corsResponse(204);
};

export const main = middyfy(handler);
