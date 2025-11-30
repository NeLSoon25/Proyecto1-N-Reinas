from typing import List, Literal, Optional
from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# 👉 Cuando ya tengas tu frontend en Vercel, pon aquí su URL:
#    p.ej. "https://nqueens-frontend.vercel.app"
origins = [
    "http://localhost:5173",  # para desarrollo local
    "https://TU-FRONTEND.vercel.app",  # 👈 reemplaza esto después del deploy
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SolveRequest(BaseModel):
    n: int
    mode: Literal["batch", "step"] = "batch"
    step_index: int = 0
    final_only: bool = False


class Snapshot(BaseModel):
    step: int
    row: int
    col: int
    action: Literal["place", "remove"]
    board: List[int]


class SolveResponse(BaseModel):
    n: int
    total_steps: int
    snapshots: Optional[List[Snapshot]] = None
    solution: Optional[List[int]] = None
    is_last_step: Optional[bool] = None
    current_step_index: Optional[int] = None


def is_safe(board: List[int], row: int, col: int) -> bool:
    for r in range(row):
        c = board[r]
        if c == col:
            return False
        if abs(c - col) == abs(r - row):
            return False
    return True


def solve_n_queens(n: int):
    board = [-1] * n
    snapshots: List[Snapshot] = []
    step_counter = 0
    solution: List[int] = []

    def backtrack(row: int) -> bool:
        nonlocal step_counter, solution
        if row == n:
            solution = board.copy()
            return True

        for col in range(n):
            if is_safe(board, row, col):
                board[row] = col
                snapshots.append(
                    Snapshot(
                        step=step_counter,
                        row=row,
                        col=col,
                        action="place",
                        board=board.copy(),
                    )
                )
                step_counter += 1

                if backtrack(row + 1):
                    return True

                board[row] = -1
                snapshots.append(
                    Snapshot(
                        step=step_counter,
                        row=row,
                        col=col,
                        action="remove",
                        board=board.copy(),
                    )
                )
                step_counter += 1
        return False

    backtrack(0)
    return solution, snapshots


@app.post("/api/solve", response_model=SolveResponse)
async def solve(req: SolveRequest):
    n = req.n
    if n < 4 or n > 12:
        return SolveResponse(
            n=n,
            total_steps=0,
            snapshots=[],
            solution=None
        )

    solution, snapshots = solve_n_queens(n)
    total_steps = len(snapshots)

    if req.final_only:
        return SolveResponse(
            n=n,
            total_steps=total_steps,
            snapshots=None,
            solution=solution
        )

    if req.mode == "batch":
        return SolveResponse(
            n=n,
            total_steps=total_steps,
            snapshots=snapshots,
            solution=solution
        )

    if total_steps == 0:
        return SolveResponse(
            n=n,
            total_steps=0,
            snapshots=[],
            solution=None,
            is_last_step=True,
            current_step_index=0
        )

    idx = max(0, min(req.step_index, total_steps - 1))
    current_snapshot = snapshots[idx]

    return SolveResponse(
        n=n,
        total_steps=total_steps,
        snapshots=[current_snapshot],
        solution=solution if idx == total_steps - 1 else None,
        is_last_step=(idx == total_steps - 1),
        current_step_index=idx
    )
