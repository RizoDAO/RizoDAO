type ProfileStatsProps = {
  posts: number;
  followers: number;
  following: number;
  reviews: number;
};

export function ProfileStats({ posts, followers, following, reviews }: ProfileStatsProps) {
  return (
    <div className="grid grid-cols-4 gap-4 bg-white rounded-2xl border border-[#D7CCC8] p-5 mb-6">
      {[
        { label: "Publicaciones", valor: posts },
        { label: "Seguidores", valor: followers },
        { label: "Siguiendo", valor: following },
        { label: "Resenas", valor: reviews },
      ].map((stat) => (
        <div key={stat.label} className="text-center">
          <p className="text-2xl font-bold text-[#3E2723]"
            style={{ fontFamily: "var(--font-playfair)" }}>
            {stat.valor}
          </p>
          <p className="text-xs text-[#A1887F] mt-0.5">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
