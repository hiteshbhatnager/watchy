export interface ApiResponse<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResult<T> {
  docs: T[];
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface User {
  _id: string;
  userName: string;
  email: string;
  fullname: string;
  role?: "user" | "moderator" | "admin";
  isBlocked?: boolean;
  avatar: string;
  coverImage?: string;
  watchHistory?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChannelProfile extends User {
  subscriberCount: number;
  channelSubscribedToCount: number;
  isSubscribed: boolean;
}

export interface VideoOwner {
  _id: string;
  userName: string;
  fullname: string;
  avatar: string;
}

export interface Video {
  _id: string;
  videoFile: string;
  thumbnail: string;
  title: string;
  description: string;
  discription?: string;
  duration: number;
  views: number;
  owner?: VideoOwner;
  isPublish: boolean;
  likesCount?: number;
  isLiked?: boolean;
  subscribersCount?: number;
  isSubscribed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  content: string;
  video: string;
  owner: VideoOwner;
  likesCount?: number;
  isLiked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Tweet {
  _id: string;
  content: string;
  owner: VideoOwner;
  likesCount?: number;
  isLiked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Playlist {
  _id: string;
  name: string;
  description: string;
  owner: string | VideoOwner;
  videos: Video[];
  createdAt: string;
  updatedAt: string;
}

export interface ChannelStats {
  totalVideos: number;
  totalViews: number;
  totalSubscribers: number;
  totalLikes: number;
}

export interface AdminOverview {
  counts: {
    totalUsers: number;
    totalVideos: number;
    totalComments: number;
    totalTweets: number;
    totalPlaylists: number;
    blockedUsers: number;
  };
}

export interface AdminComment {
  _id: string;
  content: string;
  owner?: VideoOwner;
  video?: { _id: string; title: string };
  createdAt: string;
}

export interface CloudinaryResource {
  public_id: string;
  resource_type: "video" | "image";
  format: string;
  bytes: number;
  secure_url: string;
  created_at: string;
  linked: boolean;
  linkedTo: {
    kind: "video" | "thumbnail" | "avatar" | "cover";
    videoId?: string;
    videoTitle?: string;
    owner?: {
      _id: string;
      userName: string;
      fullname: string;
    } | null;
  } | null;
}

export interface CloudinaryAudit {
  summary: {
    total: number;
    linked: number;
    unlinked: number;
    unlinkedBytes: number;
  };
  resources: CloudinaryResource[];
}
