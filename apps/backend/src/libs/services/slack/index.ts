import { WebClient } from '@slack/web-api';
import { LogFormat } from '@sauron/types';

import { ENV, ERROR_CHANNEL_NAME, SLACK_CLIENT_TOKEN } from '../../../../env';
import { getSlackChannelOverrideByServiceName } from '../../resources/slackChannelOverride';
import { generateMessageBlocks } from './messageBlocks';

const slackClient = new WebClient(SLACK_CLIENT_TOKEN);
const ERRORS_CHANNEL = `${ERROR_CHANNEL_NAME}-${ENV}-errors`;
const WARNINGS_CHANNEL = `${ERROR_CHANNEL_NAME}-${ENV}-warnings`;

    const extractSlackErrorReason = (error: unknown): string => {
      const slackError = (error as { data?: { error?: string } })?.data?.error;
      if (slackError) {
        return slackError;
      }

      if (error instanceof Error && error.message) {
        return error.message;
      }

      return 'unknown error';
    };

    const postToChannel = async (log: LogFormat, defaultChannel: string) => {
      const overrideChannel = log.serviceName
        ? await getSlackChannelOverrideByServiceName(log.serviceName)
        : undefined;

      if (overrideChannel && overrideChannel !== defaultChannel) {
        try {
          return await slackClient.chat.postMessage({
            channel: overrideChannel,
            blocks: generateMessageBlocks(log),
            text: log.functionName,
          });
        } catch (error) {
          const errorReason = extractSlackErrorReason(error);
          console.error(
            `Failed to post Slack message to overridden channel "${overrideChannel}" for service "${log.serviceName}" (${errorReason}). Falling back to "${defaultChannel}".`,
            error,
          );

          return slackClient.chat.postMessage({
            channel: defaultChannel,
            blocks: generateMessageBlocks(log, {
              warningMessage: `Failed to post to overridden channel "#${overrideChannel}" (${errorReason}). Falling back to default channel.`,
            }),
            text: log.functionName,
          });
        }
      }

      return slackClient.chat.postMessage({
        channel: defaultChannel,
        blocks: generateMessageBlocks(log),
        text: log.functionName,
      });
    };

    export const postToErrorsChannel = async (log: LogFormat) =>
      postToChannel(log, ERRORS_CHANNEL);

    export const postToWarningChannel = async (log: LogFormat) =>
      postToChannel(log, WARNINGS_CHANNEL);
