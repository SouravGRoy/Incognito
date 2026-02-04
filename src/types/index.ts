export interface City {
  id: string;
  name: string;
  state: string;
}

export interface College {
  id: string;
  name: string;
  city_id: string;
  type: 'college' | 'school';
}

export interface Post {
  id: string;
  community_id: string;
  user_id: string;
  content?: string;
  media_urls?: string[];
  media_type: 'image' | 'video' | 'text' | 'poll';
  is_anonymous: boolean;
  event_id?: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  created_at: string;
  updated_at: string;
  user?: {
    name: string;
    username?: string;
    anonymous_id: string;
    profile_picture?: string;
  };
  liked_by_user?: boolean;
  bookmarked_by_user?: boolean;
}

export interface Event {
  id: string;
  community_id: string;
  created_by: string;
  title: string;
  description?: string;
  image_url?: string;
  category?: string;
  event_date: string;
  event_time?: string;
  location?: string;
  is_18_plus: boolean;
  interested_count: number;
  going_count: number;
  created_at: string;
  user_response?: 'interested' | 'going' | null;
}

export interface Story {
  id: string;
  user_id: string;
  community_id: string;
  media_url: string;
  media_type: 'image' | 'video';
  is_anonymous: boolean;
  views_count: number;
  expires_at: string;
  created_at: string;
  user?: {
    name: string;
    username?: string;
    anonymous_id: string;
    profile_picture?: string;
  };
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  is_anonymous: boolean;
  created_at: string;
  user?: {
    name: string;
    username?: string;
    anonymous_id: string;
    profile_picture?: string;
  };
}

export interface AnonymousGroupMessage {
  id: string;
  chat_id: string;
  user_id: string;
  message: string;
  created_at: string;
  anonymous_id?: string;
}

export interface PrivateChat {
  id: string;
  user1_id: string;
  user2_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
  other_user?: {
    id: string;
    name: string;
    username?: string;
    profile_picture?: string;
  };
  last_message?: {
    message: string;
    created_at: string;
  };
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title?: string;
  message?: string;
  data?: any;
  is_read: boolean;
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  username?: string;
  anonymous_id: string;
  profile_picture?: string;
  cover_photo?: string;
  bio?: string;
  date_of_birth: string;
  gender: 'Male' | 'Female' | 'Other';
  city_id: string;
  college_id: string;
  is_premium: boolean;
  premium_expiry?: string;
  school_mode: boolean;
  points: number;
  followers_count?: number;
  following_count?: number;
  posts_count?: number;
  created_at: string;
}
