import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { SlackChannelOverrideDTO } from '@sauron/types';
import { SAURON_API_URL } from '../../env';

interface ApiResponse<T> {
  data: T;
}

export const slackChannelOverrideApi = createApi({
  reducerPath: 'slackChannelOverrideApi',
  baseQuery: fetchBaseQuery({ baseUrl: `${SAURON_API_URL}/v1` }),
  tagTypes: ['SlackChannelOverride'],

  endpoints: (builder) => ({
    getSlackChannelOverrides: builder.query<SlackChannelOverrideDTO[], void>({
      query: () => '/slack-channel-overrides',
      transformResponse: (response: ApiResponse<SlackChannelOverrideDTO[]>) =>
        response.data,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ serviceName }) => ({
                type: 'SlackChannelOverride' as const,
                id: serviceName,
              })),
              'SlackChannelOverride',
            ]
          : ['SlackChannelOverride'],
    }),

    upsertSlackChannelOverride: builder.mutation<
      SlackChannelOverrideDTO,
      { serviceName: string; channelName: string }
    >({
      query: ({ serviceName, channelName }) => ({
        url: `/slack-channel-overrides/${encodeURIComponent(serviceName)}`,
        method: 'PUT',
        body: { channelName },
      }),
      transformResponse: (response: ApiResponse<SlackChannelOverrideDTO>) =>
        response.data,
      invalidatesTags: ['SlackChannelOverride'],
    }),

    deleteSlackChannelOverride: builder.mutation<void, string>({
      query: (serviceName) => ({
        url: `/slack-channel-overrides/${encodeURIComponent(serviceName)}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_, __, serviceName) => [
        { type: 'SlackChannelOverride', id: serviceName },
        'SlackChannelOverride',
      ],
    }),
  }),
});

export const {
  useGetSlackChannelOverridesQuery,
  useUpsertSlackChannelOverrideMutation,
  useDeleteSlackChannelOverrideMutation,
} = slackChannelOverrideApi;
