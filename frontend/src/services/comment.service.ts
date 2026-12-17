import { apiRequest } from "../api/client";
import type { Comment, PaginatedResult } from "../types";

export const commentService = {
  getVideoComments: (videoId: string, page = 1, limit = 10) =>
    apiRequest<PaginatedResult<Comment>>(
      `/comments/get-all-comments/${videoId}?page=${page}&limit=${limit}`
    ),

  addComment: (videoId: string, content: string) =>
    apiRequest<Comment>(`/comments/add-comments/${videoId}`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),

  editComment: (commentId: string, content: string) =>
    apiRequest<Comment>(`/comments/edit-comments/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify({ content }),
    }),

  deleteComment: (commentId: string) =>
    apiRequest<Record<string, never>>(`/comments/delete-comments/${commentId}`, {
      method: "DELETE",
    }),
};
