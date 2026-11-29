export function Insignia({ clase, children }: { clase: string; children: React.ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${clase}`}>{children}</span>;
}
