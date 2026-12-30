import React, { useEffect, useState } from 'react';
import { SlackChannelOverrideDTO } from '@sauron/types';
import { formatDistanceToNow } from 'date-fns';
import classNames from 'classnames';

import {
  useDeleteSlackChannelOverrideMutation,
  useGetSlackChannelOverridesQuery,
} from '../../redux/api/slackChannelOverrideApi';
import { GenericButton } from '../common/buttons';
import { borderClasses } from '../../styling';
import AddOrUpdateSlackChannelOverrideModal from './AddOrUpdateSlackChannelOverrideModal';

const tableStyling = 'grid grid-cols-12 gap-4';

const SlackChannelOverridesList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOverride, setEditingOverride] =
    useState<SlackChannelOverrideDTO | null>(null);
  const [deletingServiceName, setDeletingServiceName] = useState<string | null>(
    null
  );

  const {
    data: overrides,
    isLoading,
    isError,
    error,
  } = useGetSlackChannelOverridesQuery();

  const [
    deleteSlackChannelOverride,
    { isLoading: isDeleting, isSuccess: deleteSuccess, isError: deleteError },
  ] = useDeleteSlackChannelOverrideMutation();

  const filteredOverrides = (overrides || []).filter(
    (override) =>
      override.serviceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      override.channelName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenCreateModal = () => {
    setEditingOverride(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (override: SlackChannelOverrideDTO) => {
    setEditingOverride(override);
    setModalOpen(true);
  };

  const handleModalOpenChange = (open: boolean) => {
    setModalOpen(open);
    if (!open) {
      setEditingOverride(null);
    }
  };

  const handleDelete = async (serviceName: string) => {
    setDeletingServiceName(serviceName);
    await deleteSlackChannelOverride(serviceName);
  };

  useEffect(() => {
    if (deleteSuccess || deleteError) {
      setDeletingServiceName(null);
    }
  }, [deleteSuccess, deleteError]);

  if (isLoading) {
    return <div>Loading Slack Channel Overrides...</div>;
  }

  if (isError) {
    return (
      <div>
        Error:{' '}
        {(error as { data?: { message?: string } })?.data?.message ||
          (error as Error).message}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
          <div className="relative w-full sm:w-auto sm:min-w-[300px]">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Service name or Slack channel"
              className={classNames(borderClasses, 'p-2 rounded-lg w-full')}
            />
          </div>
          <div className="flex gap-2">
            <GenericButton text="Add Override" onClick={handleOpenCreateModal} />
          </div>
        </div>

        {filteredOverrides.length === 0 ? (
          <div className="text-center py-16 bg-muted/30 rounded-lg border border-dashed">
            <div className="text-muted-foreground">
              {searchQuery
                ? 'No matching channel overrides found'
                : 'No Slack channel overrides yet'}
            </div>
            <button className="mt-4" onClick={handleOpenCreateModal}>
              Add Your First Override
            </button>
          </div>
        ) : (
          <div className="rounded-md border">
            <div
              className={classNames(
                tableStyling,
                'p-3 px-6 text-sm font-medium',
                'border-b'
              )}
            >
              <div className="col-span-5">Service Name</div>
              <div className="col-span-5">Slack Channel</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            <div className="divide-y">
              {filteredOverrides.map((override, index) => {
                const timestamp =
                  override.updatedAt || override.createdAt || new Date();
                const formattedDate = formatDistanceToNow(timestamp, {
                  addSuffix: true,
                });

                return (
                  <div
                    key={override.serviceName}
                    className={classNames(
                      tableStyling,
                      'p-3 px-6 items-center hover:bg-muted/20 animate-fade-in group hover:bg-background-300',
                      {
                        'rounded-b-md': index === filteredOverrides.length - 1,
                      }
                    )}
                  >
                    <div className="col-span-5">
                      <div className="font-medium truncate">
                        {override.serviceName}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Updated {formattedDate}
                      </div>
                    </div>

                    <div className="col-span-5 overflow-hidden">
                      <span className="border border-dashed rounded-md px-2 py-1 inline-block truncate">
                        #{override.channelName}
                      </span>
                    </div>

                    <div className="col-span-2 flex flex-col items-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <GenericButton
                        text="Edit"
                        onClick={() => handleOpenEditModal(override)}
                        size="sm"
                      />

                      <GenericButton
                        text="Delete"
                        onClick={() => handleDelete(override.serviceName)}
                        primary={false}
                        size="sm"
                        destructive
                        loading={
                          deletingServiceName === override.serviceName &&
                          isDeleting
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <AddOrUpdateSlackChannelOverrideModal
          onOpenChange={handleModalOpenChange}
          override={editingOverride}
        />
      )}
    </>
  );
};

export default SlackChannelOverridesList;
