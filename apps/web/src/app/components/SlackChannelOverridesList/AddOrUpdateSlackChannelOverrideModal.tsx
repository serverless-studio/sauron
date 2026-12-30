import classNames from 'classnames';
import React, { useState } from 'react';
import { SlackChannelOverrideDTO } from '@sauron/types';

import { borderClasses } from '../../styling';
import { GenericButton } from '../common/buttons';
import { useUpsertSlackChannelOverrideMutation } from '../../redux/api/slackChannelOverrideApi';

interface AddOrUpdateSlackChannelOverrideModalProps {
  onOpenChange: (open: boolean) => void;
  override?: SlackChannelOverrideDTO | null;
}

const AddOrUpdateSlackChannelOverrideModal: React.FC<
  AddOrUpdateSlackChannelOverrideModalProps
> = ({ onOpenChange, override }) => {
  const isEditing = Boolean(override);

  const [serviceName, setServiceName] = useState(override?.serviceName ?? '');
  const [channelName, setChannelName] = useState(override?.channelName ?? '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [upsertSlackChannelOverride, { isLoading: isSaving }] =
    useUpsertSlackChannelOverrideMutation();

  const trimmedServiceName = serviceName.trim();
  const trimmedChannelName = channelName.trim().replace(/^#+/, '').trim();

  const isUnchanged =
    isEditing &&
    trimmedServiceName === override?.serviceName &&
    trimmedChannelName === override?.channelName;

  const saveDisabled =
    !trimmedServiceName || !trimmedChannelName || isUnchanged;

  const handleClose = () => {
    setErrorMessage(null);
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveDisabled) {
      return;
    }

    setErrorMessage(null);

    try {
      await upsertSlackChannelOverride({
        serviceName: trimmedServiceName,
        channelName: trimmedChannelName,
      }).unwrap();
      onOpenChange(false);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        (err instanceof Error ? err.message : 'Failed to save override');
      setErrorMessage(message);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 backdrop-filter backdrop-blur-sm m-0">
      <div
        className={classNames(
          borderClasses,
          'bg-background-400 p-8 rounded-lg w-full max-w-md'
        )}
      >
        <h2 className="text-xl font-semibold">
          {isEditing ? 'Edit Channel Override' : 'Add Channel Override'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          <div className="space-y-2">
            <label htmlFor="serviceName">Service Name</label>
            <br />
            <input
              id="serviceName"
              className={classNames('p-2 border rounded-md w-full', {
                'opacity-60 cursor-not-allowed': isEditing,
              })}
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="e.g. payments"
              disabled={isEditing}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="channelName">Slack Channel Name</label>
            <br />
            <input
              id="channelName"
              className="p-2 border rounded-md w-full"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder="e.g. broken-service"
            />
            <p className="text-xs text-muted-foreground">
              Make sure the Sauron Slack bot is invited to this channel.
            </p>
          </div>

          {errorMessage && (
            <div className="text-sm text-red-500">{errorMessage}</div>
          )}

          <div className="flex space-x-2">
            <GenericButton
              text="Cancel"
              primary={false}
              onClick={handleClose}
            />
            <GenericButton
              text="Save"
              primary={true}
              disabled={saveDisabled}
              loading={isSaving}
            />
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOrUpdateSlackChannelOverrideModal;
