import errorSuppressions from './errorSuppressions';
import slackChannelOverrides from './slackChannelOverrides';

export default {
  ...errorSuppressions,
  ...slackChannelOverrides,
};
