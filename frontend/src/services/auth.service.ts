import { apiRequest } from "../api/client";
import type { ChannelProfile, User, Video } from "../types";

export const authService = {
  register: (formData: FormData) =>
    apiRequest<{ user: User; accessToken: string; refreshToken: string }>(
      "/user/register",
      {
        method: "POST",
        body: formData,
        skipRefresh: true,
      }
    ),

  login: (payload: { email?: string; userName?: string; password: string }) =>
    apiRequest<{ user: User; accessToken: string; refreshToken: string }>(
      "/user/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
        skipRefresh: true,
      }
    ),

  logout: () =>
    apiRequest<Record<string, never>>("/user/logout", {
      method: "POST",
    }),

  getCurrentUser: () => apiRequest<User>("/user/get-current-user"),

  changePassword: (payload: {
    oldPass: string;
    newPass: string;
    confPass: string;
  }) =>
    apiRequest<Record<string, never>>("/user/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateProfile: (payload: { fullname: string; email: string }) =>
    apiRequest<User>("/user/update-profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  updateAvatar: (formData: FormData) =>
    apiRequest<User>("/user/update-avatar", {
      method: "PATCH",
      body: formData,
    }),

  updateCover: (formData: FormData) =>
    apiRequest<User>("/user/update-cover", {
      method: "PATCH",
      body: formData,
    }),

  getChannelProfile: (userName: string) =>
    apiRequest<ChannelProfile>(`/user/c/${encodeURIComponent(userName)}`),

  getWatchHistory: () => apiRequest<Video[]>("/user/watch-history"),

  deleteAccount: (password: string) =>
    apiRequest<Record<string, never>>("/user/delete-account", {
      method: "DELETE",
      body: JSON.stringify({ password }),
    }),
};
