import { apiRequest } from "../api/client";
import type { PaginatedResult, Video } from "../types";

export interface VideoQueryParams {
  page?: number;
  limit?: number;
  query?: string;
  sortBy?: "createdAt" | "views" | "duration" | "title";
  sortType?: "asc" | "desc";
  userId?: string;
}

export const videoService = {
  getAllVideos: (params: VideoQueryParams = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        search.set(key, String(value));
      }
    });
    const qs = search.toString();
    return apiRequest<PaginatedResult<Video>>(`/video${qs ? `?${qs}` : ""}`);
  },

  uploadVideo: (formData: FormData) =>
    apiRequest<Video>("/video/upload-video", {
      method: "POST",
      body: formData,
    }),

  getVideoById: (videoId: string) =>
    apiRequest<Video>(`/video/get-video/${videoId}`),

  updateVideo: (videoId: string, formData: FormData) =>
    apiRequest<Video>(`/video/update-video/${videoId}`, {
      method: "PATCH",
      body: formData,
    }),

  deleteVideo: (videoId: string) =>
    apiRequest<Record<string, never>>(`/video/delete-video/${videoId}`, {
      method: "DELETE",
    }),

  togglePublishStatus: (videoId: string) =>
    apiRequest<Video>(`/video/publish-toggle/${videoId}`, {
      method: "PATCH",
    }),
};
