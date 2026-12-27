import { apiRequest } from "../api/client";
import type {
  AdminComment,
  AdminOverview,
  CloudinaryAudit,
  PaginatedResult,
  Playlist,
  Tweet,
  User,
  Video,
} from "../types";

export const adminService = {
  login: (payload: { email?: string; userName?: string; password: string }) =>
    apiRequest<{ user: User; accessToken: string; refreshToken: string }>(
      "/admin/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
        skipRefresh: true,
      }
    ),

  createUser: (formData: FormData) =>
    apiRequest<User>("/admin/users", {
      method: "POST",
      body: formData,
    }),

  getOverview: () => apiRequest<AdminOverview>("/admin/overview"),

  getUsers: (page = 1, q = "") =>
    apiRequest<PaginatedResult<User>>(
      `/admin/users?page=${page}&limit=20${q ? `&q=${encodeURIComponent(q)}` : ""}`
    ),

  updateUserRole: (userId: string, role: "user" | "moderator" | "admin") =>
    apiRequest<User>(`/admin/users/${userId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),

  toggleBlockUser: (userId: string) =>
    apiRequest<User>(`/admin/users/${userId}/block`, {
      method: "PATCH",
    }),

  deleteUser: (userId: string) =>
    apiRequest<Record<string, never>>(`/admin/users/${userId}`, {
      method: "DELETE",
    }),

  getVideos: (page = 1, q = "") =>
    apiRequest<PaginatedResult<Video>>(
      `/admin/videos?page=${page}&limit=20${q ? `&q=${encodeURIComponent(q)}` : ""}`
    ),

  toggleVideoPublish: (videoId: string) =>
    apiRequest<Video>(`/admin/videos/${videoId}/publish`, {
      method: "PATCH",
    }),

  deleteVideo: (videoId: string) =>
    apiRequest<Record<string, never>>(`/admin/videos/${videoId}`, {
      method: "DELETE",
    }),

  getTweets: (page = 1, q = "") =>
    apiRequest<PaginatedResult<Tweet>>(
      `/admin/tweets?page=${page}&limit=20${q ? `&q=${encodeURIComponent(q)}` : ""}`
    ),

  deleteTweet: (tweetId: string) =>
    apiRequest<Record<string, never>>(`/admin/tweets/${tweetId}`, {
      method: "DELETE",
    }),

  getComments: (page = 1, q = "") =>
    apiRequest<PaginatedResult<AdminComment>>(
      `/admin/comments?page=${page}&limit=20${q ? `&q=${encodeURIComponent(q)}` : ""}`
    ),

  deleteComment: (commentId: string) =>
    apiRequest<Record<string, never>>(`/admin/comments/${commentId}`, {
      method: "DELETE",
    }),

  getPlaylists: (page = 1) =>
    apiRequest<PaginatedResult<Playlist>>(
      `/admin/playlists?page=${page}&limit=20`
    ),

  deletePlaylist: (playlistId: string) =>
    apiRequest<Record<string, never>>(`/admin/playlists/${playlistId}`, {
      method: "DELETE",
    }),

  cleanupOrphans: () =>
    apiRequest<{ deletedVideos: number }>("/admin/cleanup-orphans", {
      method: "POST",
    }),

  getCloudinaryAudit: () => apiRequest<CloudinaryAudit>("/admin/cloudinary"),

  deleteCloudinaryResource: (publicId: string, resourceType: "video" | "image") =>
    apiRequest<Record<string, never>>(
      `/admin/cloudinary?publicId=${encodeURIComponent(publicId)}&resourceType=${resourceType}`,
      { method: "DELETE" }
    ),

  purgeUnlinkedCloudinary: () =>
    apiRequest<{ removedVideos: number; removedImages: number }>(
      "/admin/cloudinary/purge-unlinked",
      { method: "POST" }
    ),
};
