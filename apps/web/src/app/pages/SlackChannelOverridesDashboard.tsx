import SlackChannelOverridesList from '../components/SlackChannelOverridesList';

const SlackChannelOverridesDashboard = () => {
  return (
    <div>
      <div>
        <div className="flex items-center">
          <div className="rounded-full bg-primary animate-pulse"></div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Slack Channel Overrides
          </h1>
        </div>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Override the destination Slack channel for alerts by service name.
          <br />
          Services without an override will post to the default Sauron channel.
        </p>
        <p className="text-sm text-muted-foreground mt-2">
          Note: Changes may take up to 1 minute to take effect due to Lambda
          caching.
        </p>

        <div className="my-6">
          <h2 className="text-xl font-medium mb-4">Active Overrides</h2>
          <SlackChannelOverridesList />
        </div>
      </div>
    </div>
  );
};

export default SlackChannelOverridesDashboard;
