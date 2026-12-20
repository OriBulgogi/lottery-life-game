import { useEffect, useRef } from "react";

// 올해가 얼마나 흘렀는지 보여주는 얇은 막대. 시간이 멈추면 막대도 멈춘다.
// progress는 0~1을 돌려주는 함수 (리렌더 없이 requestAnimationFrame으로 그린다).

export function YearProgress({ progress, running }: { progress: () => number; running: boolean }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0;
    const draw = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${progress()})`;
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [progress]);
  return (
    <div className={`year-progress${running ? "" : " stopped"}`} title={running ? "시간이 흐르는 중" : "시간이 멈춤"}>
      <div ref={bar} className="year-progress-bar" />
    </div>
  );
}
