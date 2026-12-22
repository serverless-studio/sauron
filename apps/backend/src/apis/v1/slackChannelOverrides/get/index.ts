import { defaultCors } from '../../../../libs/helpers/api/cors';
import apiDynamoAccess from '../../../../awsResources/roles/scoped/apiDynamoAccess';
import { handlerPath } from '../../../../libs/handlerResolver';
import { AWSFunction } from '../../../../libs/types/aws';

export const getSlackChannelOverrides: AWSFunction = {
  handler: `${handlerPath(__dirname)}/handler.main`,
  role: apiDynamoAccess.name,
  events: [
    {
      http: {
        method: 'GET',
        path: 'v1/slack-channel-overrides',
        cors: defaultCors,
      },
    },
  ],
};
