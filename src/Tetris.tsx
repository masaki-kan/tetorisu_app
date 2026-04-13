import React, { useState, useEffect, useCallback } from "react";

// 型定義
type TetrominoKey = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

type Cell = string | 0;

type Board = Cell[][];

interface Tetromino {
  shape: number[][];
  color: string;
}

interface Piece extends Tetromino {
  x: number;
  y: number;
}

// テトリスのピース定義
const TETROMINOS: Record<TetrominoKey, Tetromino> = {
  I: { shape: [[1, 1, 1, 1]], color: "#00f0f0" },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: "#f0f000",
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: "#a000f0",
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: "#00f000",
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: "#f00000",
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: "#0000f0",
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: "#f0a000",
  },
};

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

// 空のボードを作成
const createEmptyBoard = (): Board =>
  Array.from({ length: BOARD_HEIGHT }, () =>
    Array<Cell>(BOARD_WIDTH).fill(0)
  );

// ランダムなテトロミノを取得
const getRandomTetromino = (): Piece => {
  const tetrominos = Object.keys(TETROMINOS) as TetrominoKey[];
  const random = tetrominos[Math.floor(Math.random() * tetrominos.length)];
  return {
    shape: TETROMINOS[random].shape,
    color: TETROMINOS[random].color,
    x:
      Math.floor(BOARD_WIDTH / 2) -
      Math.floor(TETROMINOS[random].shape[0].length / 2),
    y: 0,
  };
};

// ピースを回転
const rotatePiece = (piece: Piece): Piece => {
  const rotated = piece.shape[0].map((_, index) =>
    piece.shape.map((row) => row[index]).reverse()
  );
  return { ...piece, shape: rotated };
};

// 衝突検出
const isCollision = (piece: Piece, board: Board, dx = 0, dy = 0): boolean => {
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const newX = piece.x + x + dx;
        const newY = piece.y + y + dy;

        if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
          return true;
        }

        if (newY >= 0 && board[newY][newX]) {
          return true;
        }
      }
    }
  }
  return false;
};

// ピースをボードに配置
const placePiece = (piece: Piece, board: Board): Board => {
  const newBoard = board.map((row) => [...row]);
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const boardY = piece.y + y;
        const boardX = piece.x + x;
        if (boardY >= 0) {
          newBoard[boardY][boardX] = piece.color;
        }
      }
    }
  }
  return newBoard;
};

// 完成したラインをクリア
const clearLines = (board: Board): { board: Board; clearedLines: number } => {
  const newBoard = board.filter((row) => row.some((cell) => !cell));
  const clearedLines = BOARD_HEIGHT - newBoard.length;

  while (newBoard.length < BOARD_HEIGHT) {
    newBoard.unshift(Array<Cell>(BOARD_WIDTH).fill(0));
  }

  return { board: newBoard, clearedLines };
};

// ゲーム用のボードを作成（現在のピースを含む）
const getGameBoard = (board: Board, piece: Piece | null): Board => {
  const gameBoard = board.map((row) => [...row]);

  if (piece) {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const boardY = piece.y + y;
          const boardX = piece.x + x;
          if (
            boardY >= 0 &&
            boardY < BOARD_HEIGHT &&
            boardX >= 0 &&
            boardX < BOARD_WIDTH
          ) {
            gameBoard[boardY][boardX] = piece.color;
          }
        }
      }
    }
  }

  return gameBoard;
};

// ピースを着地させる共通処理
const landPiece = (
  piece: Piece,
  board: Board,
  nextPiece: Piece,
  setBoard: React.Dispatch<React.SetStateAction<Board>>,
  setScore: React.Dispatch<React.SetStateAction<number>>,
  setLines: React.Dispatch<React.SetStateAction<number>>,
  setNextPiece: React.Dispatch<React.SetStateAction<Piece>>,
  setGameOver: React.Dispatch<React.SetStateAction<boolean>>
): Piece => {
  const newBoard = placePiece(piece, board);
  const { board: clearedBoard, clearedLines } = clearLines(newBoard);

  setBoard(clearedBoard);
  setScore((prev) => prev + clearedLines * 100);
  setLines((prev) => prev + clearedLines);

  const newPiece = nextPiece;
  setNextPiece(getRandomTetromino());

  if (isCollision(newPiece, clearedBoard)) {
    setGameOver(true);
    return piece;
  }

  return newPiece;
};

const Tetris: React.FC = () => {
  const [board, setBoard] = useState<Board>(createEmptyBoard);
  const [currentPiece, setCurrentPiece] = useState<Piece>(getRandomTetromino);
  const [nextPiece, setNextPiece] = useState<Piece>(getRandomTetromino);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [dropTime, setDropTime] = useState(1000);

  // ピースを移動
  const movePiece = useCallback(
    (dx: number, dy: number) => {
      if (gameOver || isPaused) return;

      setCurrentPiece((prev) => {
        if (!isCollision(prev, board, dx, dy)) {
          return { ...prev, x: prev.x + dx, y: prev.y + dy };
        }
        return prev;
      });
    },
    [board, gameOver, isPaused]
  );

  // ピースを回転
  const rotateCurrentPiece = useCallback(() => {
    if (gameOver || isPaused) return;

    setCurrentPiece((prev) => {
      const rotated = rotatePiece(prev);
      if (!isCollision(rotated, board)) {
        return rotated;
      }
      return prev;
    });
  }, [board, gameOver, isPaused]);

  // ピースをハードドロップ（即座に着地）
  const hardDrop = useCallback(() => {
    if (gameOver || isPaused) return;

    setCurrentPiece((prev) => {
      let newY = prev.y;
      while (!isCollision(prev, board, 0, newY - prev.y + 1)) {
        newY++;
      }
      const dropped: Piece = { ...prev, y: newY };

      return landPiece(
        dropped,
        board,
        nextPiece,
        setBoard,
        setScore,
        setLines,
        setNextPiece,
        setGameOver
      );
    });
  }, [board, gameOver, isPaused, nextPiece]);

  // ピースを落とす
  const dropPiece = useCallback(() => {
    if (gameOver || isPaused) return;

    setCurrentPiece((prev) => {
      if (!isCollision(prev, board, 0, 1)) {
        return { ...prev, y: prev.y + 1 };
      } else {
        return landPiece(
          prev,
          board,
          nextPiece,
          setBoard,
          setScore,
          setLines,
          setNextPiece,
          setGameOver
        );
      }
    });
  }, [board, gameOver, isPaused, nextPiece]);

  // キーボードイベント
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          movePiece(-1, 0);
          break;
        case "ArrowRight":
          e.preventDefault();
          movePiece(1, 0);
          break;
        case "ArrowDown":
          e.preventDefault();
          dropPiece();
          break;
        case "ArrowUp":
          e.preventDefault();
          rotateCurrentPiece();
          break;
        case " ":
          e.preventDefault();
          hardDrop();
          break;
        case "p":
        case "P":
          setIsPaused((prev) => !prev);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [movePiece, dropPiece, rotateCurrentPiece, hardDrop]);

  // ゲームループ
  useEffect(() => {
    if (gameOver || isPaused) return;

    const interval = setInterval(() => {
      dropPiece();
    }, dropTime);

    return () => clearInterval(interval);
  }, [dropPiece, dropTime, gameOver, isPaused]);

  // 速度調整
  useEffect(() => {
    const level = Math.floor(lines / 10);
    setDropTime(Math.max(50, 1000 - level * 100));
  }, [lines]);

  // ゲームリセット
  const resetGame = () => {
    setBoard(createEmptyBoard());
    setCurrentPiece(getRandomTetromino());
    setNextPiece(getRandomTetromino());
    setScore(0);
    setLines(0);
    setGameOver(false);
    setIsPaused(false);
    setDropTime(1000);
  };

  const gameBoard = getGameBoard(board, currentPiece);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4">
      <h1 className="text-4xl font-bold mb-4">テトリス</h1>

      <div className="flex gap-8 items-start">
        {/* ゲームボード */}
        <div className="border-2 border-gray-400 bg-black">
          {gameBoard.map((row, y) => (
            <div key={y} className="flex">
              {row.map((cell, x) => (
                <div
                  key={x}
                  className="w-6 h-6 border border-gray-800"
                  style={{
                    backgroundColor: cell || "transparent",
                  }}
                />
              ))}
            </div>
          ))}
        </div>

        {/* サイドパネル */}
        <div className="flex flex-col gap-4">
          {/* 次のピース */}
          <div className="border border-gray-400 p-3 bg-gray-800">
            <h3 className="text-lg font-semibold mb-2">次のピース</h3>
            <div className="grid grid-cols-4 gap-1">
              {Array.from({ length: 4 }, (_, y) => (
                <div key={y} className="contents">
                  {Array.from({ length: 4 }, (_, x) => {
                    const inShape =
                      nextPiece.shape[y] && nextPiece.shape[y][x];
                    return (
                      <div
                        key={x}
                        className="w-4 h-4 border border-gray-600"
                        style={{
                          backgroundColor: inShape
                            ? nextPiece.color
                            : "transparent",
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* スコア */}
          <div className="border border-gray-400 p-3 bg-gray-800">
            <div className="text-sm">スコア: {score}</div>
            <div className="text-sm">ライン: {lines}</div>
            <div className="text-sm">レベル: {Math.floor(lines / 10) + 1}</div>
          </div>

          {/* 操作方法 */}
          <div className="border border-gray-400 p-3 bg-gray-800 text-xs">
            <h3 className="font-semibold mb-2">操作方法</h3>
            <div>←→: 移動</div>
            <div>↓: 落下</div>
            <div>↑: 回転</div>
            <div>スペース: ハードドロップ</div>
            <div>P: 一時停止</div>
          </div>

          {/* コントロールボタン */}
          <div className="flex flex-col gap-2">
            <button
              onClick={() => setIsPaused((prev) => !prev)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded"
              disabled={gameOver}
            >
              {isPaused ? "再開" : "一時停止"}
            </button>
            <button
              onClick={resetGame}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded"
            >
              リセット
            </button>
          </div>
        </div>
      </div>

      {/* ゲームオーバー表示 */}
      {gameOver && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-gray-800 p-8 rounded-lg text-center">
            <h2 className="text-2xl font-bold mb-4">ゲームオーバー</h2>
            <div className="mb-4">
              <div>最終スコア: {score}</div>
              <div>クリアライン: {lines}</div>
            </div>
            <button
              onClick={resetGame}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded"
            >
              もう一度プレイ
            </button>
          </div>
        </div>
      )}

      {/* 一時停止表示 */}
      {isPaused && !gameOver && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-gray-800 p-8 rounded-lg text-center">
            <h2 className="text-2xl font-bold">一時停止中</h2>
            <p className="mt-2">Pキーで再開</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tetris;
