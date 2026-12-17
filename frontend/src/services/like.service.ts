import { apiRequest } from "../api/client";
import type { Video } from "../types";

export const likeService = {
  toggleVideoLike: (videoId: string) =>
    apiRequest<{ isLiked: boolean }>(`/like/toggle/v/${videoId}`, {
      method: "POST",
    }),

  toggleCommentLike: (commentId: string) =>
    apiRequest<{ isLiked: boolean }>(`/like/toggle/c/${commentId}`, {
      method: "POST",
    }),

  toggleTweetLike: (tweetId: string) =>
    apiRequest<{ isLiked: boolean }>(`/like/toggle/t/${tweetId}`, {
      method: "POST",
    }),

  getLikedVideos: () => apiRequest<Video[]>("/like/videos"),
};
