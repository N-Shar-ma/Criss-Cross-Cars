import { GAME_MODES } from "./gameModes.js"

const TIME_DISPLAY_DECIMAL_PLACES = 1

const COUNTED_ENTITY_OPACITY = "0.65"
const TALLY_TILT_RANGE_DEGREES = 6
const SWIPE_FEEDBACK_DURATION_MS = 420
const SWIPE_FEEDBACK_THICKNESS_RATIO = 0.018
const MIN_SWIPE_FEEDBACK_THICKNESS_PX = 10
const MAX_SWIPE_FEEDBACK_THICKNESS_PX = 20
const SWIPE_FEEDBACK_DIAGONAL_ANGLE_DEGREES = 28
const RAIN_BLUR = "0.28vw"
const CLEAR_SKY_COLOR = "#a8d8ea"
const NIGHT_SKY_COLOR = "#1b263b"
const CLEAR_AMBIENT_TINT = "rgba(0,0,0,0)"
const NIGHT_AMBIENT_TINT = "rgba(10, 15, 35, 0.35)"
const NOTEPAD_HINTS = Object.freeze({
    [GAME_MODES.CLASSIC]: Object.freeze({
        ltr: "LEFT → RIGHT [S / D]",
        rtl: "RIGHT → LEFT [K / J]"
    }),
    [GAME_MODES.ZEN]: Object.freeze({
        ltr: "LEFT → RIGHT [S]",
        rtl: "RIGHT → LEFT [K]"
    })
})

function getElement(id) {
    const element = document.getElementById(id)
    if (!element) {
        throw new Error(`Required game element #${id} was not found`)
    }
    return element
}

export function createGameView() {
    const elements = {
        gameViewport: getElement("game-viewport"),
        swipeFeedback: getElement("swipe-feedback"),
        entityLayer: getElement("entity-layer"),
        eventStatus: getElement("event-status"),
        foliageContainer: getElement("foliage-container"),
        overlay: getElement("overlay-screen"),
        overlayTitle: getElement("overlay-title"),
        overlayDescription: getElement("overlay-desc"),
        startButton: getElement("start-btn"),
        startZenButton: getElement("start-zen-btn"),
        pauseButton: getElement("pause-btn"),
        recoverButton: getElement("recover-btn"),
        timeDisplay: getElement("time-display"),
        bestTime: getElement("best-time"),
        bestLtr: getElement("best-ltr"),
        bestRtl: getElement("best-rtl"),
        hintLtr: getElement("hint-ltr"),
        hintRtl: getElement("hint-rtl"),
        countLtr: getElement("count-ltr"),
        countRtl: getElement("count-rtl"),
        tallyLtr: getElement("tally-ltr"),
        tallyRtl: getElement("tally-rtl")
    }
    const entityElements = new Map()
    let swipeFeedbackTimeout = null

    function getTallyGrid(direction) {
        return direction === "ltr" ? elements.tallyLtr : elements.tallyRtl
    }

    function updateModeHints(mode) {
        const hints = NOTEPAD_HINTS[mode] ?? NOTEPAD_HINTS[GAME_MODES.CLASSIC]
        elements.hintLtr.textContent = hints.ltr
        elements.hintRtl.textContent = hints.rtl
    }

    function clearSwipeFeedback() {
        if (swipeFeedbackTimeout !== null) {
            clearTimeout(swipeFeedbackTimeout)
            swipeFeedbackTimeout = null
        }
        elements.swipeFeedback.classList.remove("is-visible")
        elements.swipeFeedback.hidden = true
    }

    return {
        resetGame(mode = GAME_MODES.CLASSIC) {
            clearSwipeFeedback()
            entityElements.clear()
            elements.entityLayer.replaceChildren()
            elements.tallyLtr.replaceChildren()
            elements.tallyRtl.replaceChildren()
            elements.countLtr.textContent = "0"
            elements.countRtl.textContent = "0"
            updateModeHints(mode)
            elements.foliageContainer.style.transform = "translateX(0)"
            document.documentElement.style.setProperty("--blur-amount", "0px")
            document.documentElement.style.setProperty("--ambient-tint", "rgba(0,0,0,0)")
            document.documentElement.style.setProperty("--sky-color", CLEAR_SKY_COLOR)
            elements.eventStatus.textContent = "Weather: Clear Day"
            elements.startButton.hidden = false
            elements.startZenButton.hidden = false
            elements.pauseButton.hidden = false
            elements.recoverButton.hidden = true
        },

        getInputPosition(clientX, clientY) {
            const bounds = elements.gameViewport.getBoundingClientRect()
            return {
                x: (clientX - bounds.left) / bounds.width,
                y: (clientY - bounds.top) / bounds.height,
                width: bounds.width,
                height: bounds.height
            }
        },

        showSwipeFeedback(type, size, position) {
            const bounds = elements.gameViewport.getBoundingClientRect()
            const thickness = Math.min(
                Math.max(bounds.width * SWIPE_FEEDBACK_THICKNESS_RATIO, MIN_SWIPE_FEEDBACK_THICKNESS_PX),
                MAX_SWIPE_FEEDBACK_THICKNESS_PX
            )
            const diagonalAngle = Math.PI * SWIPE_FEEDBACK_DIAGONAL_ANGLE_DEGREES / 180
            const halfWidth = type === "diagonal"
                ? (size * Math.cos(diagonalAngle) + thickness * Math.sin(diagonalAngle)) / 2
                : thickness / 2
            const halfHeight = type === "diagonal"
                ? (size * Math.sin(diagonalAngle) + thickness * Math.cos(diagonalAngle)) / 2
                : size / 2
            const centerX = Math.min(Math.max(position.x * bounds.width, halfWidth), bounds.width - halfWidth)
            const centerY = Math.min(Math.max(position.y * bounds.height, halfHeight), bounds.height - halfHeight)

            elements.swipeFeedback.dataset.swipeType = type
            elements.swipeFeedback.style.left = `${centerX}px`
            elements.swipeFeedback.style.top = `${centerY}px`
            elements.swipeFeedback.style.setProperty("--swipe-feedback-size", `${size}px`)
            elements.swipeFeedback.hidden = false
            elements.swipeFeedback.classList.remove("is-visible")
            void elements.swipeFeedback.offsetWidth
            elements.swipeFeedback.classList.add("is-visible")

            if (swipeFeedbackTimeout !== null) {
                clearTimeout(swipeFeedbackTimeout)
            }
            swipeFeedbackTimeout = setTimeout(() => {
                elements.swipeFeedback.classList.remove("is-visible")
                elements.swipeFeedback.hidden = true
                swipeFeedbackTimeout = null
            }, SWIPE_FEEDBACK_DURATION_MS)
        },

        updateTime(seconds) {
            elements.timeDisplay.textContent = seconds.toFixed(TIME_DISPLAY_DECIMAL_PLACES)
        },

        updateCount(direction, count) {
            getElement(`count-${direction}`).textContent = String(count)
        },

        updateHighScores(highScores) {
            elements.bestTime.textContent = highScores.bestTime.toFixed(TIME_DISPLAY_DECIMAL_PLACES)
            elements.bestLtr.textContent = String(highScores.bestLtr)
            elements.bestRtl.textContent = String(highScores.bestRtl)
        },

        createEntity(entity) {
            const element = document.createElement("div")
            element.className = `entity lane-${entity.direction} ${entity.type}`
            if (entity.type === "distraction") {
                element.textContent = "🚲"
            } else {
                element.style.background = entity.color
            }
            element.style.left = `${entity.x * 100}%`
            element.style.width = `${entity.width * 100}%`
            elements.entityLayer.appendChild(element)
            entityElements.set(entity.id, element)
        },

        updateEntity(entity) {
            const element = entityElements.get(entity.id)
            if (!element) return

            element.style.left = `${entity.x * 100}%`
            if (entity.counted) {
                element.style.opacity = COUNTED_ENTITY_OPACITY
            }
        },

        removeEntity(entityId) {
            const element = entityElements.get(entityId)
            if (!element) return

            element.remove()
            entityElements.delete(entityId)
        },

        clearTallySet(direction) {
            getTallyGrid(direction).firstElementChild?.remove()
        },

        renderTallyMark(direction, count, tallySetSize) {
            const grid = getTallyGrid(direction)
            const remainder = count % tallySetSize
            if (remainder === 1) {
                const group = document.createElement("div")
                group.className = "tally-group"
                grid.appendChild(group)
            }

            const currentGroup = grid.lastElementChild
            if (!currentGroup) {
                throw new Error(`Cannot render a tally mark without a group for ${direction}`)
            }

            const mark = document.createElement("div")
            mark.className = remainder === 0 ? "slash" : "stroke"
            if (remainder !== 0) {
                const tilt = (Math.random() * TALLY_TILT_RANGE_DEGREES - TALLY_TILT_RANGE_DEGREES / 2).toFixed(1)
                mark.style.transform = `rotate(${tilt}deg)`
            }
            currentGroup.appendChild(mark)
            grid.scrollTop = grid.scrollHeight
        },

        hideOverlay() {
            elements.overlay.style.display = "none"
        },

        showGameOver(description, recoveryAvailable, mode = GAME_MODES.CLASSIC) {
            const isZen = mode === GAME_MODES.ZEN
            elements.overlayTitle.textContent = "Game Over!"
            elements.overlayDescription.textContent = description
            elements.pauseButton.hidden = true
            elements.recoverButton.hidden = !recoveryAvailable
            elements.startButton.textContent = isZen ? "Try Classic Mode" : "Play Classic Again"
            elements.startZenButton.textContent = isZen ? "Play Zen Again" : "Try Zen Mode"
            elements.startButton.hidden = false
            elements.startZenButton.hidden = false
            elements.overlay.style.display = "flex"
        },

        showRecoveryCountdown(secondsRemaining) {
            const suffix = secondsRemaining === 1 ? "" : "s"
            elements.overlayTitle.textContent = "Get Ready!"
            elements.overlayDescription.textContent = `Counting resumes in ${secondsRemaining} second${suffix}.`
            elements.startButton.hidden = true
            elements.startZenButton.hidden = true
            elements.recoverButton.hidden = true
            elements.pauseButton.hidden = true
            elements.overlay.style.display = "flex"
        },

        showPaused() {
            elements.overlayTitle.textContent = "Paused"
            elements.overlayDescription.textContent = "The game is paused. Resume when you’re ready."
            elements.startButton.textContent = "Resume"
            elements.startButton.hidden = false
            elements.startZenButton.hidden = true
            elements.recoverButton.hidden = true
            elements.pauseButton.hidden = true
            elements.overlay.style.display = "flex"
        },

        showPauseButton() {
            elements.pauseButton.hidden = false
        },

        prepareRecovery() {
            elements.recoverButton.hidden = true
            elements.startButton.hidden = true
            elements.startZenButton.hidden = true
            elements.pauseButton.hidden = true
            elements.overlayTitle.textContent = "Get Ready!"
            elements.overlay.style.display = "flex"
        },

        beginWeatherEvent() {
            document.documentElement.style.setProperty("--blur-amount", "0px")
        },

        showWeatherEvent(eventType, { gapOffsetX, isNight }) {
            if (eventType === "wind") {
                elements.foliageContainer.style.transform = `translateX(${gapOffsetX * 100}%)`
                elements.eventStatus.textContent = "Event: Gusty Wind (Gap Shifted!)"
            } else if (eventType === "rain") {
                document.documentElement.style.setProperty("--blur-amount", RAIN_BLUR)
                elements.eventStatus.textContent = "Event: Rain on Window"
            } else if (eventType === "rush") {
                elements.eventStatus.textContent = "Event: Peak Traffic!"
            } else if (eventType === "daynight") {
                document.documentElement.style.setProperty("--sky-color", isNight ? NIGHT_SKY_COLOR : CLEAR_SKY_COLOR)
                document.documentElement.style.setProperty(
                    "--ambient-tint",
                    isNight ? NIGHT_AMBIENT_TINT : CLEAR_AMBIENT_TINT
                )
                elements.eventStatus.textContent = isNight ? "Time: Dusk / Night" : "Time: Clear Day"
            } else {
                elements.eventStatus.textContent = "Weather: Calm"
            }
        }
    }
}
