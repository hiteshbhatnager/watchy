import { apiRequest } from "../api/client";
import type { Tweet } from "../types";

export const tweetService = {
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
