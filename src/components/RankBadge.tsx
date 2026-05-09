export function RankBadge({ rank }: { rank: string }) {
  const cls =
    rank === 'S'
      ? 'rank-S'
      : rank === 'A'
      ? 'rank-A'
      : rank === 'B'
      ? 'rank-B'
      : rank === 'C'
      ? 'rank-C'
      : 'rank-D';
  return <span className={`badge ${cls}`}>Rank {rank}</span>;
}
