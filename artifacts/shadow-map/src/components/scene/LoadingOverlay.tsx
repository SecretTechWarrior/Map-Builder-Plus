import { useProgress } from "@react-three/drei";

export function LoadingOverlay() {
  const { progress, active } = useProgress();

  if (!active && progress >= 100) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 text-white">
      <div className="mb-4 text-lg font-medium tracking-wide">
        Loading Shadow Map…
      </div>
      <div className="h-2 w-64 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-emerald-400 transition-all duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-2 text-sm text-slate-400">{Math.round(progress)}%</div>
    </div>
  );
}
