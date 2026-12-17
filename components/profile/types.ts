export type UserProfile = {
  id: string;
  email: string;
  name: string | null;
  bio: string | null;
  hairType: string | null;
  role: string;
  tokens: number;
  avatar: string | null;
  stellarPublicKey: string | null;
  onboardingCompleted: boolean;
  latitude: number | null;
  longitude: number | null;
  _count: { posts: number; reviews: number };
};

export type ProfileTab = "publicaciones" | "resenas" | "guardados" | "credenciales";
