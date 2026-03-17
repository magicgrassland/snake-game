'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

// 游戏配置
const GRID_SIZE = 20
const CELL_SIZE = 20
const INITIAL_SPEED = 280

// 方向类型
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'

// 坐标类型
interface Position {
  x: number
  y: number
}

// 游戏状态类型
type GameState = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER'

export default function SnakeGame() {
  // 蛇的位置
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }])
  // 食物位置
  const [food, setFood] = useState<Position>({ x: 15, y: 10 })
  // 当前方向
  const [direction, setDirection] = useState<Direction>('RIGHT')
  // 分数
  const [score, setScore] = useState(0)
  // 最高分
  const [highScore, setHighScore] = useState(0)
  // 游戏状态
  const [gameState, setGameState] = useState<GameState>('IDLE')
  // 方向引用，防止快速按键导致反向
  const directionRef = useRef(direction)
  // 游戏状态引用，用于在 interval 中获取最新状态
  const gameStateRef = useRef(gameState)
  // 画布引用
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 分数引用
  const scoreRef = useRef(score)

  // 同步游戏状态到引用
  useEffect(() => {
    gameStateRef.current = gameState
  }, [gameState])

  // 同步分数到引用
  useEffect(() => {
    scoreRef.current = score
  }, [score])

  // 同步方向到引用
  useEffect(() => {
    directionRef.current = direction
  }, [direction])

  // 生成随机食物位置
  const generateFood = useCallback((currentSnake: Position[]): Position => {
    let newFood: Position
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      }
    } while (currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y))
    return newFood
  }, [])

  // 初始化游戏
  const initGame = useCallback(() => {
    const initialSnake = [{ x: 10, y: 10 }]
    setSnake(initialSnake)
    setFood(generateFood(initialSnake))
    setDirection('RIGHT')
    directionRef.current = 'RIGHT'
    setScore(0)
    scoreRef.current = 0
    setGameState('PLAYING')
    gameStateRef.current = 'PLAYING'
  }, [generateFood])

  // 开始游戏
  const startGame = () => {
    initGame()
  }

  // 暂停游戏
  const pauseGame = () => {
    setGameState('PAUSED')
  }

  // 继续游戏
  const resumeGame = () => {
    setGameState('PLAYING')
  }

  // 重新开始游戏
  const restartGame = () => {
    initGame()
  }

  // 游戏主循环
  useEffect(() => {
    if (gameState !== 'PLAYING') return

    const gameLoop = setInterval(() => {
      // 再次检查游戏状态，确保在 PLAYING 状态
      if (gameStateRef.current !== 'PLAYING') {
        return
      }

      setSnake(prevSnake => {
        // 双重检查
        if (gameStateRef.current !== 'PLAYING') {
          return prevSnake
        }

        const head = { ...prevSnake[0] }

        // 根据方向移动
        switch (directionRef.current) {
          case 'UP':
            head.y -= 1
            break
          case 'DOWN':
            head.y += 1
            break
          case 'LEFT':
            head.x -= 1
            break
          case 'RIGHT':
            head.x += 1
            break
        }

        // 穿墙处理：从另一边出现
        if (head.x < 0) {
          head.x = GRID_SIZE - 1
        } else if (head.x >= GRID_SIZE) {
          head.x = 0
        }
        if (head.y < 0) {
          head.y = GRID_SIZE - 1
        } else if (head.y >= GRID_SIZE) {
          head.y = 0
        }

        // 检测是否撞到自己
        if (prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
          // 更新最高分
          setHighScore(prev => Math.max(prev, scoreRef.current))
          // 设置游戏结束状态
          setGameState('GAME_OVER')
          gameStateRef.current = 'GAME_OVER'
          return prevSnake
        }

        // 新的蛇身
        const newSnake = [head, ...prevSnake]

        // 检测是否吃到食物
        if (head.x === food.x && head.y === food.y) {
          setScore(prev => {
            scoreRef.current = prev + 10
            return prev + 10
          })
          setFood(generateFood(newSnake))
          return newSnake
        }

        // 没吃到食物，移除尾部
        newSnake.pop()
        return newSnake
      })
    }, INITIAL_SPEED)

    return () => clearInterval(gameLoop)
  }, [gameState, food, generateFood])

  // 键盘控制
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return

      const currentDir = directionRef.current

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir !== 'DOWN') {
            setDirection('UP')
          }
          e.preventDefault()
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir !== 'UP') {
            setDirection('DOWN')
          }
          e.preventDefault()
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir !== 'RIGHT') {
            setDirection('LEFT')
          }
          e.preventDefault()
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir !== 'LEFT') {
            setDirection('RIGHT')
          }
          e.preventDefault()
          break
        case ' ':
          // 空格键暂停
          pauseGame()
          e.preventDefault()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameState])

  // 绘制游戏
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 清空画布
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // 绘制网格
    ctx.strokeStyle = '#16213e'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath()
      ctx.moveTo(i * CELL_SIZE, 0)
      ctx.lineTo(i * CELL_SIZE, GRID_SIZE * CELL_SIZE)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * CELL_SIZE)
      ctx.lineTo(GRID_SIZE * CELL_SIZE, i * CELL_SIZE)
      ctx.stroke()
    }

    // 绘制食物
    const foodX = food.x * CELL_SIZE + CELL_SIZE / 2
    const foodY = food.y * CELL_SIZE + CELL_SIZE / 2
    const foodRadius = CELL_SIZE / 2 - 2

    // 食物光晕效果
    const gradient = ctx.createRadialGradient(foodX, foodY, 0, foodX, foodY, foodRadius * 1.5)
    gradient.addColorStop(0, '#ff6b6b')
    gradient.addColorStop(0.5, '#ee5a5a')
    gradient.addColorStop(1, 'rgba(238, 90, 90, 0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(foodX, foodY, foodRadius * 1.5, 0, Math.PI * 2)
    ctx.fill()

    // 食物主体
    ctx.fillStyle = '#ff6b6b'
    ctx.beginPath()
    ctx.arc(foodX, foodY, foodRadius, 0, Math.PI * 2)
    ctx.fill()

    // 绘制蛇
    snake.forEach((segment, index) => {
      const x = segment.x * CELL_SIZE
      const y = segment.y * CELL_SIZE

      // 蛇头颜色较亮
      if (index === 0) {
        const headGradient = ctx.createLinearGradient(x, y, x + CELL_SIZE, y + CELL_SIZE)
        headGradient.addColorStop(0, '#4ade80')
        headGradient.addColorStop(1, '#22c55e')
        ctx.fillStyle = headGradient
      } else {
        // 蛇身渐变颜色
        const alpha = 1 - (index / snake.length) * 0.4
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`
      }

      // 绘制圆角矩形
      const radius = 4
      const padding = 1
      ctx.beginPath()
      ctx.roundRect(x + padding, y + padding, CELL_SIZE - padding * 2, CELL_SIZE - padding * 2, radius)
      ctx.fill()

      // 蛇头眼睛
      if (index === 0) {
        ctx.fillStyle = '#fff'
        const eyeSize = 3
        const eyeOffset = 5

        let eye1X, eye1Y, eye2X, eye2Y
        switch (directionRef.current) {
          case 'UP':
            eye1X = x + eyeOffset
            eye1Y = y + eyeOffset
            eye2X = x + CELL_SIZE - eyeOffset - eyeSize
            eye2Y = y + eyeOffset
            break
          case 'DOWN':
            eye1X = x + eyeOffset
            eye1Y = y + CELL_SIZE - eyeOffset - eyeSize
            eye2X = x + CELL_SIZE - eyeOffset - eyeSize
            eye2Y = y + CELL_SIZE - eyeOffset - eyeSize
            break
          case 'LEFT':
            eye1X = x + eyeOffset
            eye1Y = y + eyeOffset
            eye2X = x + eyeOffset
            eye2Y = y + CELL_SIZE - eyeOffset - eyeSize
            break
          default: // RIGHT
            eye1X = x + CELL_SIZE - eyeOffset - eyeSize
            eye1Y = y + eyeOffset
            eye2X = x + CELL_SIZE - eyeOffset - eyeSize
            eye2Y = y + CELL_SIZE - eyeOffset - eyeSize
        }
        ctx.fillRect(eye1X, eye1Y, eyeSize, eyeSize)
        ctx.fillRect(eye2X, eye2Y, eyeSize, eyeSize)
      }
    })

    // 暂停遮罩
    if (gameState === 'PAUSED') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = '#fff'
      ctx.font = 'bold 24px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('游戏暂停', canvas.width / 2, canvas.height / 2)
    }

    // 游戏结束遮罩
    if (gameState === 'GAME_OVER') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = '#fff'
      ctx.font = 'bold 24px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 10)
      ctx.font = '16px Arial'
      ctx.fillText(`得分: ${score}`, canvas.width / 2, canvas.height / 2 + 20)
    }

    // 待机状态提示
    if (gameState === 'IDLE') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = '#fff'
      ctx.font = '16px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('点击开始游戏', canvas.width / 2, canvas.height / 2)
    }
  }, [snake, food, gameState, score])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-800/50 border-slate-700 backdrop-blur-sm">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            贪吃蛇
          </CardTitle>
          <div className="flex justify-center gap-4 mt-2">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm">分数:</span>
              <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30 text-lg px-3">
                {score}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm">最高分:</span>
              <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-lg px-3">
                {highScore}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          {/* 游戏画布 */}
          <div className="relative rounded-lg overflow-hidden shadow-2xl shadow-green-500/10">
            <canvas
              ref={canvasRef}
              width={GRID_SIZE * CELL_SIZE}
              height={GRID_SIZE * CELL_SIZE}
              className="block"
            />
          </div>

          {/* 控制按钮 */}
          <div className="flex gap-3 flex-wrap justify-center">
            {gameState === 'IDLE' && (
              <Button
                onClick={startGame}
                size="lg"
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold px-8 shadow-lg shadow-green-500/30"
              >
                开始游戏
              </Button>
            )}
            {gameState === 'PLAYING' && (
              <Button
                onClick={pauseGame}
                size="lg"
                variant="outline"
                className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 font-semibold px-8"
              >
                暂停游戏
              </Button>
            )}
            {gameState === 'PAUSED' && (
              <>
                <Button
                  onClick={resumeGame}
                  size="lg"
                  className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold px-8 shadow-lg shadow-green-500/30"
                >
                  继续游戏
                </Button>
                <Button
                  onClick={restartGame}
                  size="lg"
                  variant="outline"
                  className="border-slate-500/50 text-slate-300 hover:bg-slate-500/10 font-semibold px-6"
                >
                  重新开始
                </Button>
              </>
            )}
            {gameState === 'GAME_OVER' && (
              <Button
                onClick={restartGame}
                size="lg"
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold px-8 shadow-lg shadow-green-500/30"
              >
                重新开始
              </Button>
            )}
          </div>

          {/* 操作提示 */}
          <div className="text-center text-slate-400 text-sm mt-2">
            <p className="mb-1">
              使用 <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">↑</kbd>{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">↓</kbd>{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">←</kbd>{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">→</kbd> 或{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">W</kbd>{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">A</kbd>{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">S</kbd>{' '}
              <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">D</kbd> 控制方向
            </p>
            <p>
              按 <kbd className="px-2 py-1 bg-slate-700 rounded text-slate-300 text-xs">空格</kbd> 暂停游戏
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

