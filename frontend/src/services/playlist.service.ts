import { apiRequest } from "../api/client";
import type { Playlist } from "../types";

export const playlistService = {
  createPlaylist: (payload: { name: string; description?: string }) =>
    apiRequest<Playlist>("/playlist", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getUserPlaylists: (userId: string) =>
    apiRequest<Playlist[]>(`/playlist/user/${userId}`),

  getPlaylistById: (playlistId: string) =>
    apiRequest<Playlist>(`/playlist/${playlistId}`),

  updatePlaylist: (
    playlistId: string,
    payload: { name?: string; description?: string }
  ) =>
    apiRequest<Playlist>(`/playlist/${playlistId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deletePlaylist: (playlistId: string) =>
    apiRequest<Record<string, never>>(`/playlist/${playlistId}`, {
      method: "DELETE",
    }),

  addVideoToPlaylist: (videoId: string, playlistId: string) =>
    apiRequest<Playlist>(`/playlist/add/${videoId}/${playlistId}`, {
      method: "PATCH",
    }),

  removeVideoFromPlaylist: (videoId: string, playlistId: string) =>
    apiRequest<Playlist>(`/playlist/remove/${videoId}/${playlistId}`, {
      method: "PATCH",
    }),
};
