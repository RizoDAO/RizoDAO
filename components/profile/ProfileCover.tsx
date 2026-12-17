import FollowButton from "@/components/perfil/FollowButton";
import type { UserProfile } from "@/components/profile/types";

type ProfileCoverProps = {
  userInicial: string;
  isOwnProfile: boolean;
  userEmail: string | null | undefined;
  perfil: UserProfile | null;
  following: boolean;
  onEdit: () => void;
  onFollowChange: (next: boolean) => void;
};

export function ProfileCover({
  userInicial, isOwnProfile, userEmail, perfil, following, onEdit, onFollowChange,
}: ProfileCoverProps) {
  return (
    <div className="relative mb-16">
      <div className="w-full h-48 rounded-3xl bg-gradient-to-br from-[#D7CCC8] via-[#D7CCC8] to-[#BCAAA4]" />

      {/* Avatar */}
      <div className="absolute -bottom-12 left-8">
        <div className="w-24 h-24 rounded-full border-4 border-white bg-[#8D6E63] flex items-center justify-center shadow-md">
          <span className="text-3xl font-bold text-white"
            style={{ fontFamily: "var(--font-playfair)" }}>
            {userInicial}
          </span>
        </div>
      </div>

      {/* Boton editar / seguir */}
      <div className="absolute bottom-4 right-4">
        {isOwnProfile ? (
          <button
            onClick={onEdit}
            className="bg-white border border-[#D7CCC8] text-[#4E342E] px-4 py-2 rounded-full text-xs font-medium hover:bg-[#FAF8F5] transition-colors"
          >
            Editar perfil
          </button>
        ) : (
          userEmail &&
          perfil && (
            <FollowButton
              viewerEmail={userEmail}
              targetUserId={perfil.id}
              initialFollowing={following}
              onChange={onFollowChange}
            />
          )
        )}
      </div>
    </div>
  );
}
