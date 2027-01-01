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
const CONTROL_TAB_TYPES = Object.freeze(["keyboard", "touch"])
const NOTEPAD_HINTS = Object.freeze({
    [GAME_MODES.CLASSIC]: Object.freeze({
        keyboard: Object.freeze({
            ltr: "LEFT → RIGHT [S / D]",
            rtl: "RIGHT → LEFT [K / J]"
        }),
        touch: Object.freeze({
            ltr: "LEFT → RIGHT [ON LEFT HALF: VERTICAL / DIAGONAL SWIPE]",
            rtl: "RIGHT → LEFT [ON RIGHT HALF: VERTICAL / DIAGONAL SWIPE]"
        })
    }),
    [GAME_MODES.ZEN]: Object.freeze({
        keyboard: Object.freeze({
            ltr: "LEFT → RIGHT [S]",
            rtl: "RIGHT → LEFT [K]"
        }),
        touch: Object.freeze({
            ltr: "LEFT → RIGHT [ON LEFT HALF: VERTICAL SWIPE]",
            rtl: "RIGHT → LEFT [ON RIGHT HALF: VERTICAL SWIPE]"
        })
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
        overlaySummary: getElement("overlay-summary"),
        overlayResultReason: getElement("overlay-result-reason"),
        resultTime: getElement("result-time"),
        resultLtr: getElement("result-ltr"),
        resultRtl: getElement("result-rtl"),
        recoveryDetail: getElement("recovery-detail"),
        instructionsView: getElement("instructions-view"),
        backButton: getElement("back-btn"),
        overlayActions: getElement("overlay-actions"),
        howToPlayButton: getElement("how-to-play-btn"),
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
    const controlTabs = {
        keyboard: getElement("control-keyboard-tab"),
        touch: getElement("control-touch-tab")
    }
    const controlPanels = {
        [GAME_MODES.CLASSIC]: {
            keyboard: getElement("classic-keyboard-panel"),
            touch: getElement("classic-touch-panel")
        },
        [GAME_MODES.ZEN]: {
            keyboard: getElement("zen-keyboard-panel"),
            touch: getElement("zen-touch-panel")
        }
    }
    const entityElements = new Map()
    let swipeFeedbackTimeout = null
    let currentInputMethod = "keyboard"
    let currentGameMode = GAME_MODES.CLASSIC

    function selectControlTab(controlType) {
        if (!CONTROL_TAB_TYPES.includes(controlType)) {
            throw new Error(`Unknown control tab: ${controlType}`)
        }

        for (const tabType of CONTROL_TAB_TYPES) {
            const isSelected = tabType === controlType
            controlTabs[tabType].setAttribute("aria-selected", String(isSelected))
            controlTabs[tabType].tabIndex = isSelected ? 0 : -1
        }
        for (const panels of Object.values(controlPanels)) {
            for (const tabType of CONTROL_TAB_TYPES) {
                panels[tabType].hidden = tabType !== controlType
            }
        }
    }

    function handleControlTabKeyDown(event, controlType) {
        let nextTabType = null
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            nextTabType = controlType === "keyboard" ? "touch" : "keyboard"
        } else if (event.key === "Home") {
            nextTabType = CONTROL_TAB_TYPES[0]
        } else if (event.key === "End") {
            nextTabType = CONTROL_TAB_TYPES[CONTROL_TAB_TYPES.length - 1]
        }
        if (nextTabType === null) return

        event.preventDefault()
        selectControlTab(nextTabType)
        controlTabs[nextTabType].focus()
    }

    function getTallyGrid(direction) {
        return direction === "ltr" ? elements.tallyLtr : elements.tallyRtl
    }

    function updateModeHints(mode) {
        currentGameMode = mode
        const modeHints = NOTEPAD_HINTS[mode] ?? NOTEPAD_HINTS[GAME_MODES.CLASSIC]
        const hints = modeHints[currentInputMethod]
        elements.hintLtr.textContent = hints.ltr
        elements.hintRtl.textContent = hints.rtl
    }

    function setInputMethod(inputMethod) {
        if (!CONTROL_TAB_TYPES.includes(inputMethod)) {
            throw new Error(`Unknown input method: ${inputMethod}`)
        }

        currentInputMethod = inputMethod
        updateModeHints(currentGameMode)
        const hasKeyboardInput = inputMethod === "keyboard"
        elements.pauseButton.textContent = hasKeyboardInput ? "Pause (P)" : "Pause"
        elements.pauseButton.setAttribute("aria-label", hasKeyboardInput ? "Pause game (P)" : "Pause game")
    }

    function setModeActions(mode, isGameOver = false) {
        const isZen = mode === GAME_MODES.ZEN
        elements.startButton.textContent = isGameOver
            ? (isZen ? "Try Classic Mode" : "Play Classic Again")
            : "Start Classic"
        elements.startZenButton.textContent = isGameOver
            ? (isZen ? "Play Zen Again" : "Try Zen Mode")
            : "Start Zen Mode"
        elements.startButton.classList.toggle("btn-primary", !isGameOver || !isZen)
        elements.startButton.classList.toggle("btn-secondary", isGameOver && isZen)
        elements.startZenButton.classList.toggle("btn-primary", !isGameOver || isZen)
        elements.startZenButton.classList.toggle("btn-secondary", isGameOver && !isZen)

        if (isZen) {
            elements.overlayActions.insertBefore(elements.startZenButton, elements.startButton)
        } else {
            elements.overlayActions.insertBefore(elements.startButton, elements.startZenButton)
        }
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
            elements.overlayTitle.textContent = "Criss Cross Cars"
            elements.overlayDescription.textContent = "Watch the gap in the bushes and count the cars that pass."
            elements.overlayDescription.hidden = false
            elements.overlay.setAttribute("aria-describedby", "overlay-desc")
            elements.instructionsView.hidden = true
            elements.backButton.hidden = true
            elements.howToPlayButton.hidden = false
            elements.overlayActions.hidden = false
            elements.overlayActions.classList.add("is-opening")
            elements.overlayActions.classList.remove("is-single-action")
            elements.overlaySummary.hidden = true
            elements.recoveryDetail.hidden = true
            setModeActions(mode)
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

        showSwipeFeedback(type, size, position, angleDegrees = -SWIPE_FEEDBACK_DIAGONAL_ANGLE_DEGREES) {
            const bounds = elements.gameViewport.getBoundingClientRect()
            const thickness = Math.min(
                Math.max(bounds.width * SWIPE_FEEDBACK_THICKNESS_RATIO, MIN_SWIPE_FEEDBACK_THICKNESS_PX),
                MAX_SWIPE_FEEDBACK_THICKNESS_PX
            )
            const diagonalAngle = Math.PI * angleDegrees / 180
            const halfWidth = type === "diagonal"
                ? (size * Math.abs(Math.cos(diagonalAngle)) + thickness * Math.abs(Math.sin(diagonalAngle))) / 2
                : thickness / 2
            const halfHeight = type === "diagonal"
                ? (size * Math.abs(Math.sin(diagonalAngle)) + thickness * Math.abs(Math.cos(diagonalAngle))) / 2
                : size / 2
            const centerX = Math.min(Math.max(position.x * bounds.width, halfWidth), bounds.width - halfWidth)
            const centerY = Math.min(Math.max(position.y * bounds.height, halfHeight), bounds.height - halfHeight)

            elements.swipeFeedback.dataset.swipeType = type
            elements.swipeFeedback.style.left = `${centerX}px`
            elements.swipeFeedback.style.top = `${centerY}px`
            elements.swipeFeedback.style.setProperty("--swipe-feedback-size", `${size}px`)
            elements.swipeFeedback.style.setProperty("--swipe-feedback-angle", `${angleDegrees}deg`)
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

        selectControlTab,
        setInputMethod,
        handleControlTabKeyDown,

        showInstructions() {
            elements.overlayTitle.textContent = "How to Play"
            elements.overlayDescription.textContent = "Count cars as they pass through the gap. Ignore walkers and bikers."
            elements.overlayDescription.hidden = false
            elements.overlay.setAttribute("aria-describedby", "overlay-desc")
            elements.instructionsView.hidden = false
            elements.backButton.hidden = false
            elements.howToPlayButton.hidden = true
            elements.overlaySummary.hidden = true
            elements.recoverButton.hidden = true
            elements.overlayActions.hidden = true
            elements.backButton.focus()
        },

        showOpening() {
            elements.overlayTitle.textContent = "Criss Cross Cars"
            elements.overlayDescription.textContent = "Watch the gap in the bushes and count the cars that pass."
            elements.overlayDescription.hidden = false
            elements.overlay.setAttribute("aria-describedby", "overlay-desc")
            elements.instructionsView.hidden = true
            elements.backButton.hidden = true
            elements.howToPlayButton.hidden = false
            elements.overlayActions.hidden = false
            elements.overlayActions.classList.add("is-opening")
            elements.overlayActions.classList.remove("is-single-action")
            setModeActions(GAME_MODES.CLASSIC)
            elements.howToPlayButton.focus()
        },

        showGameOver(result, mode = GAME_MODES.CLASSIC) {
            elements.overlayTitle.textContent = "Game Over!"
            elements.overlayDescription.hidden = true
            elements.overlay.setAttribute("aria-describedby", "overlay-result-reason")
            elements.overlaySummary.hidden = false
            elements.overlayResultReason.textContent = result.reason
            elements.resultTime.textContent = result.elapsed.toFixed(TIME_DISPLAY_DECIMAL_PLACES)
            elements.resultLtr.textContent = String(result.counts.ltr)
            elements.resultRtl.textContent = String(result.counts.rtl)
            elements.recoveryDetail.hidden = !result.recoveryDirection
            if (result.recoveryDirection) {
                const direction = result.recoveryDirection === "ltr" ? "Left → Right" : "Right → Left"
                elements.recoveryDetail.textContent = `Continue this run by trading ${result.recoveryTallyCost} ${direction} tallies.`
                elements.recoverButton.textContent = `Trade ${result.recoveryTallyCost} tallies to continue`
            }
            elements.pauseButton.hidden = true
            elements.recoverButton.hidden = !result.recoveryDirection
            elements.recoverButton.classList.toggle("btn-zen", mode === GAME_MODES.ZEN)
            elements.instructionsView.hidden = true
            elements.backButton.hidden = true
            elements.howToPlayButton.hidden = true
            elements.overlayActions.hidden = false
            elements.overlayActions.classList.remove("is-opening", "is-single-action")
            setModeActions(mode, true)
            elements.startButton.hidden = false
            elements.startZenButton.hidden = false
            elements.overlay.style.display = "flex"
        },

        showRecoveryCountdown(secondsRemaining) {
            const suffix = secondsRemaining === 1 ? "" : "s"
            elements.overlayTitle.textContent = "Get Ready!"
            elements.overlayDescription.textContent = `Counting resumes in ${secondsRemaining} second${suffix}.`
            elements.overlayDescription.hidden = false
            elements.overlay.setAttribute("aria-describedby", "overlay-desc")
            elements.overlaySummary.hidden = true
            elements.instructionsView.hidden = true
            elements.backButton.hidden = true
            elements.howToPlayButton.hidden = true
            elements.overlayActions.hidden = false
            elements.overlayActions.classList.remove("is-opening")
            elements.overlayActions.classList.add("is-single-action")
            elements.startButton.hidden = true
            elements.startZenButton.hidden = true
            elements.recoverButton.hidden = true
            elements.pauseButton.hidden = true
            elements.overlay.style.display = "flex"
        },

        showPaused() {
            elements.overlayTitle.textContent = "Paused"
            elements.overlayDescription.textContent = "The game is paused. Resume when you’re ready."
            elements.overlayDescription.hidden = false
            elements.overlay.setAttribute("aria-describedby", "overlay-desc")
            elements.overlaySummary.hidden = true
            elements.instructionsView.hidden = true
            elements.backButton.hidden = true
            elements.howToPlayButton.hidden = true
            elements.overlayActions.hidden = false
            elements.overlayActions.classList.remove("is-opening")
            elements.overlayActions.classList.add("is-single-action")
            elements.startButton.textContent = "Resume"
            elements.startButton.classList.add("btn-primary")
            elements.startButton.classList.remove("btn-secondary")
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
            elements.recoveryDetail.hidden = true
            elements.overlaySummary.hidden = true
            elements.overlayDescription.textContent = "Get ready to count again."
            elements.overlayDescription.hidden = false
            elements.overlay.setAttribute("aria-describedby", "overlay-desc")
            elements.instructionsView.hidden = true
            elements.backButton.hidden = true
            elements.howToPlayButton.hidden = true
            elements.overlayActions.hidden = false
            elements.overlayActions.classList.remove("is-opening")
            elements.overlayActions.classList.add("is-single-action")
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
