"use client";
import { useEffect, useState } from "react";
import type { UserProfile } from "@/components/profile/types";

type UseProfileArgs = {
  userEmail: string | null | undefined;
  viewedUserId: string | null;
  isOwnProfile: boolean;
};

/**
 * Loads a profile (own by email, or someone else's by id) plus its
 * follower/following counters from the persisted Follow table.
 */
export function useProfile({ userEmail, viewedUserId, isOwnProfile }: UseProfileArgs) {
  const [perfil, setPerfil] = useState<UserProfile | null>(null);
  const [cargando, setCargando] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  useEffect(() => {
    if (isOwnProfile && !userEmail) { setCargando(false); return; }

    const query = isOwnProfile
      ? `email=${encodeURIComponent(userEmail as string)}`
      : `id=${encodeURIComponent(viewedUserId as string)}`;

    const cargar = async () => {
      try {
        const res = await fetch(`/api/user/me?${query}`);
        const data = await res.json();
        if (!data.id) return;
        setPerfil(data);

        // Follow state and counters come from the persisted Follow table
        // (GET /api/usuarios/[id]/seguidores) instead of localStorage.
        const relRes = await fetch(
          `/api/usuarios/${encodeURIComponent(data.id)}/seguidores`,
          { headers: userEmail ? { "x-user-email": userEmail } : {} },
        );
        if (relRes.ok) {
          const rel = await relRes.json();
          if (typeof rel.followers === "number") setFollowerCount(rel.followers);
          if (typeof rel.following === "number") setFollowingCount(rel.following);
          if (!isOwnProfile) setFollowing(Boolean(rel.isFollowing));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, [isOwnProfile, userEmail, viewedUserId]);

  /** Optimistically mirrors a follow/unfollow done by FollowButton. */
  const onFollowChange = (next: boolean) => {
    setFollowing(next);
    setFollowerCount((c) => (next ? c + 1 : Math.max(0, c - 1)));
  };

  return { perfil, setPerfil, cargando, following, followerCount, followingCount, onFollowChange };
}
