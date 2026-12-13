// A score with its unit: "1 pt", "2 pts", "0 pts".
export function Points({ value, className = '' }) {
  const points = value ?? 0;
  return (
    <span className={`tnum font-black ${className}`}>
      {points}
      <span className="text-[#64748d] dark:text-[#8b95b8] text-xs font-bold"> {points === 1 ? 'pt' : 'pts'}</span>
    </span>
  );
}
