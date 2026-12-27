import { createGame } from "./game.js"
import { createGameView } from "./gameView.js"
import { loadHighScores } from "./highScores.js"

const view = createGameView()
const highScores = loadHighScores()
const game = createGame(view, highScores)
const gameViewport = document.getElementById("game-viewport")

if (!gameViewport) {
    throw new Error("Required game element #game-viewport was not found")
}

view.updateHighScores(highScores)
document.getElementById("start-btn").addEventListener("click", game.start)
document.getElementById("pause-btn").addEventListener("click", game.pause)
document.getElementById("recover-btn").addEventListener("click", game.tradeTallySet)
document.addEventListener("visibilitychange", () => {
    game.handleVisibilityChange(document.hidden)
})
window.addEventListener("keydown", game.handleKeyDown)
gameViewport.addEventListener("pointerdown", game.handlePointerDown)
gameViewport.addEventListener("pointerup", game.handlePointerUp)
gameViewport.addEventListener("pointercancel", game.handlePointerCancel)
