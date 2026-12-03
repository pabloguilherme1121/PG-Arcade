import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, ArrowRight, Flag, CircleDollarSign } from "lucide-react";
import {
  newRun,
  stepRun,
  moveRun,
  fireRun,
  type RunKind,
  type RunOptions,
} from "../lib/runEngine";
import { useAutoPause, type PlayStatus } from "./useAutoPause";
import { directionFromSwipe } from "../lib/engines";
import { runLaneRadar, runTimeProgress } from "../lib/runFeedback";
import "./ArcadeRun.css";
const names = {
  rally: "Rally de Checkpoints",
  coleta: "Coleta na Estrada",
  orbital: "Defesa Orbital",
};
export default function ArcadeRun({
  kind,
  record,
  onRecord,
}: {
  kind: RunKind;
  record: number;
  onRecord: (n: number) => void;
}) {
  const [state, setState] = useState(newRun);
  const [status, setStatus] = useState<PlayStatus>("ready");
  const [difficulty, setDifficulty] =
    useState<RunOptions["difficulty"]>("normal");
  const [limit, setLimit] = useState(900);
  const board = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; handled: boolean } | null>(null);
  const radar = runLaneRadar(state.objects);
  const progress = runTimeProgress(state.ticks, limit);
  const pause = useCallback(
    () => {
      touch.current = null;
      setStatus((s) => (s === "running" ? "paused" : s));
    },
    [],
  );
  useAutoPause(pause, status === "running", status === "done", state.score);
  useEffect(() => {
    if (status !== "running") touch.current = null;
  }, [status]);
  useEffect(() => {
    if (status !== "running") return;
    const timer = setInterval(
      () =>
        setState((s) => stepRun(s, kind, Math.random, { difficulty, limit })),
      100,
    );
    return () => clearInterval(timer);
  }, [status, kind, difficulty, limit]);
  useEffect(() => {
    if (status === "running" && (state.lives === 0 || state.ticks >= limit)) {
      onRecord(state.score);
      setStatus("done");
    }
  }, [state, status, onRecord, limit]);
  const move = (delta: number) => {
    if (status === "running") setState((s) => moveRun(s, delta));
  };
  const shoot = () => {
    if (kind === "orbital" && status === "running") setState(fireRun);
  };
  const start = () => {
    setStatus("running");
    board.current?.focus();
  };
  return (
    <div className="game-layout">
      <div className="board-column">
        <div className="scores">
          <div>
            Pontos<strong>{state.score}</strong>
          </div>
          <div>
            {limit === Infinity ? "Tempo jogado" : "Tempo"}
            <strong>
              {limit === Infinity
                ? Math.floor(state.ticks / 10)
                : Math.ceil((limit - state.ticks) / 10)}
              s
            </strong>
          </div>
        </div>
        <p role="status" className="race-lives">
          <span data-run-lives>{state.lives}</span> vidas • Etapa {1 + Math.floor(state.ticks / 300)}
          {state.streak > 1 ? ` • Combo x${state.streak}` : ""} •{" "}
          {status === "done"
            ? "Rodada concluída"
            : status === "paused"
              ? "Partida pausada"
              : state.crashCooldown > 0
                ? "Recuperando após impacto"
                : state.steerCooldown > 0
                  ? "Completando troca de faixa"
                  : "Prepare sua próxima manobra"}
        </p>
        <div className="run-premium-radar" role="group" aria-label="Radar de faixas. Mostra apenas objetos próximos já visíveis.">
          {radar.map((status, lane) => (
            <div key={lane} data-run-radar-lane={lane} data-state={status}
              data-active={state.lane === lane ? "true" : undefined}
              aria-label={`Faixa ${lane+1}: ${status === "danger" ? "obstáculo próximo" : status === "reward" ? (kind==="rally" ? "bandeira próxima" : "moeda próxima") : "sem objetos no radar"}`}>
              <span>Faixa {lane+1}</span>
              <strong>{status === "danger" ? "Atenção" : status === "reward" ? "Bônus" : "Livre"}</strong>
            </div>
          ))}
        </div>
        {progress !== null && (
          <div className="run-premium-progress" role="progressbar" aria-label="Progresso da expedição"
            aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(limit,state.ticks)}
            aria-valuetext={`${Math.ceil(Math.max(0, limit-state.ticks)/10)} segundos restantes`}>
            <span style={{width:`${progress}%`}} />
          </div>
        )}
        <div
          ref={board}
          data-run-lane={state.lane}
          className={`run-board race-board run-premium ${kind === "orbital" ? "orbital-board" : ""} ${status === "running" ? "racing-running" : ""}`}
          role="group"
          tabIndex={0}
          aria-label={`${names[kind]}. Setas, A/D ou deslize para mover, espaço para pausar${kind === "orbital" ? ", Enter para disparar" : ""}.`}
          onTouchStart={(e) => {
            touch.current = status === "running" && e.touches.length === 1
              ? { x: e.touches[0].clientX, y: e.touches[0].clientY, handled: false }
              : null;
          }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchMove={(e) => {
            if (e.touches.length !== 1) { touch.current = null; return; }
            const gesture = touch.current;
            if (!gesture || gesture.handled || status !== "running") return;
            const point = e.touches[0];
            const direction = directionFromSwipe(point.clientX - gesture.x, point.clientY - gesture.y, 24);
            if (direction === "left" || direction === "right") {
              gesture.handled = true;
              move(direction === "left" ? -1 : 1);
            }
          }}
          onTouchEnd={(e) => {
            const gesture = touch.current;
            touch.current = null;
            const end = e.changedTouches[0];
            if (!gesture || gesture.handled || !end || e.touches.length !== 0 || status !== "running") return;
            const dx = end.clientX - gesture.x;
            const dy = end.clientY - gesture.y;
            const direction = directionFromSwipe(dx, dy, 24);
            if (direction === "left") move(-1);
            if (direction === "right") move(1);
          }}
          onKeyDown={(e) => {
            const key = e.key.toLowerCase();
            if (
              (["arrowleft", "arrowright", "a", "d", " "].includes(key) ||
                (kind === "orbital" && key === "enter")) &&
              e.target === e.currentTarget
            ) {
              e.preventDefault();
              if (key === " ")
                status === "running" ? pause() : status !== "done" && start();
              else if (key === "enter") shoot();
              else move(key === "arrowleft" || key === "a" ? -1 : 1);
            }
          }}
        >
          {kind !== "orbital" && (
            <>
              <div className="road-line line-one" />
              <div className="road-line line-two" />
            </>
          )}
          {state.objects.map((o) => (
            <div
              key={o.id}
              className={`run-object ${o.reward ? "run-reward" : "run-enemy"}`}
              style={{ left: `${o.lane * 33.33 + 16.66}%`, top: `${o.y}%` }}
              aria-hidden="true"
            >
              {o.reward ? (
                kind === "rally" ? (
                  <Flag />
                ) : (
                  <CircleDollarSign />
                )
              ) : (
                <img
                  src={`${import.meta.env.BASE_URL}art/${kind === "orbital" ? "ship" : "car"}.webp`}
                  alt=""
                />
              )}
            </div>
          ))}
          {state.shots.map((s) => (
            <i
              key={s.id}
              className="laser"
              style={{ left: `${s.lane * 33.33 + 16.66}%`, top: `${s.y}%` }}
              aria-hidden="true"
            />
          ))}
          <div
            className={`race-car ${state.crashCooldown > 0 ? "race-car-recovering" : ""}`}
            data-lane={state.lane}
            data-steering={state.steerCooldown > 0}
            data-recovering={state.crashCooldown > 0}
            style={{ left: `${state.lane * 33.33 + 16.66}%` }}
          >
            <img
              src={`${import.meta.env.BASE_URL}art/${kind === "orbital" ? "ship" : "car"}.webp`}
              alt=""
            />
            <span className="sr-only">Sua faixa: {state.lane + 1}</span>
          </div>
          {status !== "running" && (
            <div className="action-overlay">
              <strong>
                {status === "paused"
                  ? "Pausa"
                  : status === "done"
                    ? `${state.score} pontos`
                    : names[kind]}
              </strong>
              <span>
                {kind === "orbital"
                  ? "Mova a nave e dispare nos invasores."
                  : kind === "rally"
                    ? "Colete bandeiras e desvie dos carros."
                    : "Colete moedas e evite o trânsito."}
              </span>
            </div>
          )}
        </div>
        <div className="wide-controls">
          <button disabled={status !== "running"} onClick={() => move(-1)}>
            <ArrowLeft />
            Esquerda
          </button>
          <button disabled={status !== "running"} onClick={() => move(1)}>
            Direita
            <ArrowRight />
          </button>
        </div>
        {kind === "orbital" && (
          <button
            className="primary fire-button"
            disabled={status !== "running"}
            onClick={shoot}
          >
            Disparar · Enter
          </button>
        )}
        <div className="game-actions">
          <button
            disabled={status === "ready" || status === "done"}
            onClick={() => {
              onRecord(state.score);
              setStatus("done");
            }}
          >
            Encerrar e salvar
          </button>
          <button
            className="primary"
            disabled={status === "done"}
            onClick={() => (status === "running" ? pause() : start())}
          >
            {status === "running"
              ? "Pausar"
              : status === "paused"
                ? "Continuar"
                : "Começar"}
          </button>
          <button
            onClick={() => {
              setState(newRun());
              setStatus("ready");
            }}
          >
            Nova rodada
          </button>
        </div>
      </div>
      <aside className="instructions">
        <div className="session-options">
          <label>
            Modo
            <select
              aria-label="Modo da expedição"
              value={String(limit)}
              disabled={status !== "ready" && status !== "done"}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              <option value="300">Sprint · 30 segundos</option>
              <option value="900">Expedição · 90 segundos</option>
              <option value="Infinity">Sobrevivência · sem limite</option>
            </select>
          </label>
          <label>
            Dificuldade
            <select
              aria-label="Dificuldade da expedição"
              value={difficulty}
              disabled={status !== "ready" && status !== "done"}
              onChange={(e) =>
                setDifficulty(e.target.value as RunOptions["difficulty"])
              }
            >
              <option value="easy">Fácil</option>
              <option value="normal">Normal</option>
              <option value="hard">Difícil</option>
            </select>
          </label>
        </div>
        <h2>
          {kind === "orbital"
            ? "Proteja sua órbita"
            : "Faça cada manobra valer"}
        </h2>
        <p>
          {kind === "orbital"
            ? "Dispare com Enter ou com o botão. Cada nave destruída vale 20 pontos. As colisões custam uma vida."
            : kind === "rally"
              ? "Cada bandeira vale 25 pontos. Escolha a faixa certa antes que ela passe. Desvie dos carros."
              : "Cada moeda vale 10 pontos. Escolha entre buscar moedas e fugir dos carros que se aproximam."}
        </p>
        <p>
          Escolha uma expedição de 90 segundos, um sprint ou sobreviva sem
          limite. O radar indica obstáculos e recompensas apenas quando já estão
          próximos e visíveis; ele não prevê novos objetos e não substitui
          observar a pista. O ritmo aumenta a cada etapa de 30 segundos. São três vidas,
          com uma breve recuperação após impactos para evitar dano impossível de reagir.
          Use setas, A/D, deslize horizontalmente ou use os botões. Cada comando
          muda uma faixa e o esterço precisa de um instante para estabilizar antes
          da próxima troca. Espaço pausa. A partida pausa ao sair da janela.
        </p>
        <p>Recorde: {record || "—"} pontos.</p>
      </aside>
    </div>
  );
}
