import { getAllSlackChannelOverrides } from '../../../../libs/resources/slackChannelOverride';
import { corsResponse } from '../../../../libs/helpers/api/responses';
import { middyfy } from '../../../../libs/lambda';

const handler = async () => {
  return corsResponse(200, {
    data: await getAllSlackChannelOverrides(),
  });
};

export const main = middyfy(handler);
