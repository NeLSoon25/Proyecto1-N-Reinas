import React, { useState, useEffect, useRef } from "react";

type Snapshot = {
  step: number;
  row: number;
  col: number;
  action: "place" | "remove";
  board: number[];
};

type SolveResponse = {
  n: number;
  total_steps: number;
  snapshots?: Snapshot[];
  solution?: number[];
  is_last_step?: boolean;
  current_step_index?: number;
};

const API_URL = "https://project1-backend-nu.vercel.app/api/solve";

const NQueensApp: React.FC = () => {
  const [n, setN] = useState(8);
  const [steps, setSteps] = useState<Snapshot[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<number | null>(null);

  const currentBoard =
    steps.length > 0 && steps[currentStepIndex]
      ? steps[currentStepIndex].board
      : Array(n).fill(-1);

  const handleSolveBatch = async () => {
    setLoading(true);
    setIsPlaying(false);
    setCurrentStepIndex(0);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ n, mode: "batch", final_only: false })
      });
      const data: SolveResponse = await res.json();
      setSteps(data.snapshots || []);
      setCurrentStepIndex(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Animación automática (play)
  useEffect(() => {
    if (isPlaying && steps.length > 0) {
      timerRef.current = window.setTimeout(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 400);

      return () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
      };
    }
  }, [isPlaying, currentStepIndex, steps.length]);

  // Siguiente paso (local, usando los snapshots ya cargados)
  const nextStep = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  // Ir al resultado final (último paso)
  const goToLastStep = () => {
    if (steps.length > 0) {
      setIsPlaying(false);
      setCurrentStepIndex(steps.length - 1);
    }
  };

  const renderBoard = () => {
    const size = n;
    const cells = [];

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const isDark = (row + col) % 2 === 1;
        const hasQueen = currentBoard[row] === col;

        cells.push(
          <div
            key={`${row}-${col}`}
            style={{
              width: 40,
              height: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: isDark ? "#769656" : "#eeeed2",
              color: "#000000",
              fontSize: 24
            }}
          >
            {hasQueen ? "♛" : ""}
          </div>
        );
      }
    }

    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${size}, 40px)`,
          border: "2px solid #333",
          marginTop: 16
        }}
      >
        {cells}
      </div>
    );
  };

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h1>Proyecto 1: Solucionador Visual de N-Reinas</h1>

      <div style={{ marginBottom: 12 }}>
        <label>
          Tamaño N: {" "}
          <input
            type="number"
            min={4}
            max={12}
            value={n}
            onChange={(e) => {
              const value = Number(e.target.value);
              if (value >= 4 && value <= 12) setN(value);
            }}
          />
        </label>
      </div>

      <button onClick={handleSolveBatch} disabled={loading}>
        {loading ? "Resolviendo..." : "Resolver"}
      </button>

      <div style={{ marginTop: 12 }}>
        <button
          onClick={() => setIsPlaying((p) => !p)}
          disabled={steps.length === 0}
        >
          {isPlaying ? "Pausa" : "Play"}
        </button>

        <button
          onClick={nextStep}
          disabled={steps.length === 0 || currentStepIndex >= steps.length - 1}
        >
          Siguiente
        </button>

        <button
          onClick={goToLastStep}
          disabled={steps.length === 0 || currentStepIndex >= steps.length - 1}
        >
          Ir al resultado
        </button>

        <span style={{ marginLeft: 8 }}>
          Paso {steps.length === 0 ? 0 : currentStepIndex + 1} / {steps.length}
        </span>
      </div>

      {renderBoard()}
    </div>
  );
};

export default NQueensApp;
