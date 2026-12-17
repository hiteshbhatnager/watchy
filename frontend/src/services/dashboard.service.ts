import { apiRequest } from "../api/client";
import type { ChannelStats, Video } from "../types";

export const dashboardService = {
  getChannelStats: () => apiRequest<ChannelStats>("/dashboard/stats"),

  getChannelVideos: () => apiRequest<Video[]>("/dashboard/videos"),
};
