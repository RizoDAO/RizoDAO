"use client";

export type TabItem<T extends string> = { id: T; label: string };

type TabBarProps<T extends string> = {
  tabs: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
};

export function TabBar<T extends string>({ tabs, active, onChange }: TabBarProps<T>) {
  return (
    <div className="flex gap-1 bg-white rounded-2xl p-1 border border-[#D7CCC8] mb-6">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={{
            backgroundColor: active === t.id ? "#8D6E63" : "transparent",
            color: active === t.id ? "white" : "#A1887F",
          }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
