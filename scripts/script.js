import { createGame } from "./game.js"
import { GAME_MODES } from "./gameModes.js"
import { createGameView } from "./gameView.js"
import { loadHighScores } from "./highScores.js"

const view = createGameView()
const highScores = loadHighScores()
const game = createGame(view, highScores)
const hasTouchInput = (navigator.maxTouchPoints ?? 0) > 0 ||
    window.matchMedia?.("(pointer: coarse)").matches === true
const initialInputMethod = hasTouchInput ? "touch" : "keyboard"
view.setInputMethod(initialInputMethod)
view.selectControlTab(initialInputMethod)
const gameViewport = document.getElementById("game-viewport")

if (!gameViewport) {
    throw new Error("Required game element #game-viewport was not found")
}

view.updateHighScores(highScores[GAME_MODES.CLASSIC])
document.getElementById("start-btn").addEventListener("click", () => {
    game.start(GAME_MODES.CLASSIC)
})
document.getElementById("start-zen-btn").addEventListener("click", () => {
    game.start(GAME_MODES.ZEN)
})
document.getElementById("pause-btn").addEventListener("click", game.pause)
document.getElementById("recover-btn").addEventListener("click", game.tradeTallySet)
const howToPlayButton = document.getElementById("how-to-play-btn")
if (!howToPlayButton) {
    throw new Error("Required game element #how-to-play-btn was not found")
}
howToPlayButton.addEventListener("pointerdown", event => {
    view.selectControlTab(event.pointerType === "touch" ? "touch" : "keyboard")
})
howToPlayButton.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
        view.selectControlTab("keyboard")
    }
})
howToPlayButton.addEventListener("click", view.showInstructions)
document.getElementById("back-btn").addEventListener("click", view.showOpening)
const instructionsView = document.getElementById("instructions-view")
if (!instructionsView) {
    throw new Error("Required game element #instructions-view was not found")
}
instructionsView.addEventListener("click", event => {
    const tab = event.target.closest?.(".control-tab")
    if (!tab) return

    view.selectControlTab(tab.dataset.controlType)
})
instructionsView.addEventListener("keydown", event => {
    const tab = event.target.closest?.(".control-tab")
    if (!tab) return

    view.handleControlTabKeyDown(event, tab.dataset.controlType)
})
document.addEventListener("visibilitychange", () => {
    game.handleVisibilityChange(document.hidden)
})
window.addEventListener("keydown", event => {
    view.setInputMethod("keyboard")
    game.handleKeyDown(event)
})
gameViewport.addEventListener("pointerdown", event => {
    view.setInputMethod(event.pointerType === "touch" ? "touch" : "keyboard")
    game.handlePointerDown(event)
})
gameViewport.addEventListener("pointerup", game.handlePointerUp)
gameViewport.addEventListener("pointercancel", game.handlePointerCancel)
