import { createGame } from "./game.js"
import { createGameView } from "./gameView.js"
import { loadHighScores } from "./highScores.js"

const view = createGameView()
const highScores = loadHighScores()
const game = createGame(view, highScores)

view.updateHighScores(highScores)
document.getElementById("start-btn").addEventListener("click", game.start)
document.getElementById("recover-btn").addEventListener("click", game.tradeTallySet)
window.addEventListener("keydown", game.handleKeyDown)
