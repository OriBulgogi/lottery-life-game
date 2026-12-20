import { motion } from "framer-motion";
import { useState } from "react";
import { AGE_OPTIONS, gameData } from "../data";
import { formatWon } from "../engine/lifeEngine";
import { randomSeed } from "../engine/random";
import type { SetupChoice } from "../engine/types";
import { SPEEDS, type Settings } from "../storage/records";

interface Props {
  initial?: { seed: string; setup: SetupChoice };
  settings: Settings;
  onSettings: (s: Settings) => void;
  onStart: (seed: string, setup: SetupChoice) => void;
  recordCount: number;
}

export function Setup({ initial, settings, onSettings, onStart, recordCount }: Props) {
  const [seed, setSeed] = useState(initial?.seed ?? randomSeed());
  const [setup, setSetup] = useState<SetupChoice>(initial?.setup ?? { age: 35, jobId: "office", wealthId: "normal" });
  const job = gameData.jobs.find((j) => j.id === setup.jobId)!;

  return (
    <motion.div className="setup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h1 className="logo">
        로또 1등에
        <br />
        당첨된다면
      </h1>
      <p className="sub">퇴근길에 산 복권 한 장이 1등에 당첨됩니다. 무조건. 그다음은 당신이 고릅니다.</p>
      <div className="setup-facts">
        <div><b>8,145,060</b><span>분의 1, 진짜 1등 확률</span></div>
        <div><b>1</b><span>이 게임에서 1등 확률</span></div>
        <div><b>{gameData.events.length}</b><span>개의 인생 갈림길</span></div>
      </div>

      <section className="panel">
        <label className="field-label">나이</label>
        <div className="seg">
          {AGE_OPTIONS.map((a) => (
            <button key={a.age} className={setup.age === a.age ? "on" : ""} onClick={() => setSetup({ ...setup, age: a.age })}>
              {a.label}
            </button>
          ))}
        </div>

        <label className="field-label">직업</label>
        <div className="chips">
          {gameData.jobs.map((j) => (
            <button key={j.id} className={setup.jobId === j.id ? "chip on" : "chip"} onClick={() => setSetup({ ...setup, jobId: j.id })}>
              {j.label}
            </button>
          ))}
        </div>
        <p className="field-note">
          연 수입 {formatWon(job.income)} · 생활비 {formatWon(job.livingCost)} · {job.retireAge}세 은퇴
        </p>

        <label className="field-label">형편</label>
        <div className="chips">
          {gameData.wealth.map((w) => (
            <button key={w.id} className={setup.wealthId === w.id ? "chip on" : "chip"} onClick={() => setSetup({ ...setup, wealthId: w.id })}>
              {w.label}
            </button>
          ))}
        </div>
        <p className="field-note">{gameData.wealth.find((w) => w.id === setup.wealthId)!.desc}</p>

        <label className="field-label" htmlFor="seed">
          운명 코드 <small>같은 코드 + 같은 선택 = 같은 인생</small>
        </label>
        <div className="seed-row">
          <input id="seed" value={seed} maxLength={16} onChange={(e) => setSeed(e.target.value.toUpperCase().replace(/\s/g, ""))} />
          <button className="ghost" onClick={() => setSeed(randomSeed())} aria-label="무작위 코드">
            🎲
          </button>
        </div>

        <label className="field-label">
          시간이 흐르는 속도 <small>1배 = 1년에 40초 · 4배 = 10초</small>
        </label>
        <div className="seg">
          {SPEEDS.map((s) => (
            <button key={s} className={settings.speed === s ? "on" : ""} onClick={() => onSettings({ ...settings, speed: s })}>
              {s}배
            </button>
          ))}
        </div>

        <label className="check">
          <input
            type="checkbox"
            checked={settings.autoSkipCutscenes}
            onChange={(e) => onSettings({ ...settings, autoSkipCutscenes: e.target.checked })}
          />
          이벤트 컷신 건너뛰기 (추첨 연출과 선택지는 나옵니다)
        </label>
      </section>

      <motion.button className="primary" whileTap={{ scale: 0.97 }} disabled={!seed} onClick={() => onStart(seed, setup)}>
        🎟️ 복권 사러 가기
      </motion.button>
      {recordCount > 0 && <p className="hint">지금까지 {recordCount}번의 인생을 살았습니다.</p>}
    </motion.div>
  );
}
