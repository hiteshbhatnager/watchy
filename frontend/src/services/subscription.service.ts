import { apiRequest } from "../api/client";
import type { Video, VideoOwner } from "../types";

export const subscriptionService = {
  toggleSubscription: (channelId: string) =>
    apiRequest<{ isSubscribed: boolean }>(`/subscription/c/${channelId}`, {
      method: "POST",
    }),

  getChannelSubscribers: (channelId: string) =>
    apiRequest<VideoOwner[]>(`/subscription/c/${channelId}`),

  getSubscribedChannels: (subscriberId: string) =>
    apiRequest<VideoOwner[]>(`/subscription/u/${subscriberId}`),

  getSubscribedFeed: () => apiRequest<Video[]>("/subscription/feed"),
};
