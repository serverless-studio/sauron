import { SlackChannelOverrideDTO } from '@sauron/types';

export type SlackChannelOverrideModel = SlackChannelOverrideDTO & {
  pk: string;
  sk: string;
};
