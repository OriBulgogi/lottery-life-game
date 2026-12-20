import { AnimatePresence } from "framer-motion";
import { useCallback, useState } from "react";
import { stateNetWorth } from "./engine/metrics";
import type { LifeState, SetupChoice } from "./engine/types";
import { Death } from "./scenes/Death";
import { Intro } from "./scenes/Intro";
import { Life } from "./scenes/Life";
import { Result } from "./scenes/Result";
import { Setup } from "./scenes/Setup";
import { loadRecords, loadSettings, saveRecord, saveSettings, type Settings } from "./storage/records";

// 게임 흐름 상태 머신:
// 인트로 → 설정 → 1등 추첨 연출 → 당첨 직후 질문 → 인생 루프 ⇄ 컷신/알림/선택지/멈춤 질문 → 죽음 연출 → 결과
type Scene =
  | { name: "intro" }
  | { name: "setup"; initial?: { seed: string; setup: SetupChoice } }
  | { name: "life"; seed: string; setup: SetupChoice; run: number }
  | { name: "death"; life: LifeState }
  | { name: "result"; life: LifeState };

function setupOf(life: LifeState): SetupChoice {
  return { age: life.startAge, jobId: life.job.id, wealthId: life.wealthId };
}

export function App() {
  const [records, setRecords] = useState(loadRecords);
  // 두 번째 방문부터는 인트로를 건너뛴다
  const [scene, setScene] = useState<Scene>(() => (records.length > 0 ? { name: "setup" } : { name: "intro" }));
  const [settings, setSettings] = useState(loadSettings);
  const [run, setRun] = useState(0);

  const updateSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  const start = (seed: string, setup: SetupChoice) => {
    setRun((r) => r + 1);
    setScene({ name: "life", seed, setup, run: run + 1 });
  };

  const onIntroDone = useCallback(() => setScene({ name: "setup" }), []);

  const onDeath = useCallback((life: LifeState) => {
    setRecords(
      saveRecord({
        seed: life.seed,
        setup: setupOf(life),
        age: life.age,
        cause: life.causeOfDeath ?? "",
        prize: life.winner.net,
        bankrupt: life.flags.includes("bankrupt"),
        peakNetWorth: life.peakNetWorth,
        finalNetWorth: stateNetWorth(life),
        endedAt: new Date().toISOString(),
      }),
    );
    setScene({ name: "death", life });
  }, []);

  return (
    <div className="app">
      <AnimatePresence mode="wait">
        {scene.name === "intro" && <Intro key="intro" onDone={onIntroDone} />}
        {scene.name === "setup" && (
          <Setup
            key="setup"
            initial={scene.initial}
            settings={settings}
            onSettings={updateSettings}
            onStart={start}
            recordCount={records.length}
          />
        )}
        {scene.name === "life" && (
          <Life
            key={`life-${scene.run}`}
            seed={scene.seed}
            setup={scene.setup}
            settings={settings}
            onSettings={updateSettings}
            onDeath={onDeath}
          />
        )}
        {scene.name === "death" && (
          <Death key="death" life={scene.life} onDone={() => setScene({ name: "result", life: scene.life })} />
        )}
        {scene.name === "result" && (
          <Result
            key="result"
            life={scene.life}
            records={records}
            onReplay={() => start(scene.life.seed, setupOf(scene.life))}
            onNew={() => setScene({ name: "setup" })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
