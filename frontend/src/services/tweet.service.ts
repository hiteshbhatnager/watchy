import { apiRequest } from "../api/client";
import type { PaginatedResult, Tweet } from "../types";

export const tweetService = {
  getAllTweets: (page = 1, limit = 15) =>
    apiRequest<PaginatedResult<Tweet>>(`/tweet?page=${page}&limit=${limit}`),

  createTweet: (content: string) =>
    apiRequest<Tweet>("/tweet", {
      method: "POST",
      body: JSON.stringify({ content }),
    }),

  getUserTweets: (userId: string) =>
    apiRequest<Tweet[]>(`/tweet/user/${userId}`),

  updateTweet: (tweetId: string, content: string) =>
    apiRequest<Tweet>(`/tweet/${tweetId}`, {
      method: "PATCH",
      body: JSON.stringify({ content }),
    }),

  deleteTweet: (tweetId: string) =>
    apiRequest<Record<string, never>>(`/tweet/${tweetId}`, {
      method: "DELETE",
    }),
};
