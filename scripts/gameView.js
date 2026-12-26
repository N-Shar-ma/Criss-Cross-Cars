const TIME_DISPLAY_DECIMAL_PLACES = 1

const COUNTED_ENTITY_OPACITY = "0.65"
const TALLY_TILT_RANGE_DEGREES = 6
const RAIN_BLUR = "0.28vw"
const CLEAR_SKY_COLOR = "#a8d8ea"
const NIGHT_SKY_COLOR = "#1b263b"
const CLEAR_AMBIENT_TINT = "rgba(0,0,0,0)"
const NIGHT_AMBIENT_TINT = "rgba(10, 15, 35, 0.35)"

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
        entityLayer: getElement("entity-layer"),
        eventStatus: getElement("event-status"),
        foliageContainer: getElement("foliage-container"),
        overlay: getElement("overlay-screen"),
        overlayTitle: getElement("overlay-title"),
        overlayDescription: getElement("overlay-desc"),
        startButton: getElement("start-btn"),
        recoverButton: getElement("recover-btn"),
        timeDisplay: getElement("time-display"),
        bestTime: getElement("best-time"),
        bestLtr: getElement("best-ltr"),
        bestRtl: getElement("best-rtl"),
        countLtr: getElement("count-ltr"),
        countRtl: getElement("count-rtl"),
        tallyLtr: getElement("tally-ltr"),
        tallyRtl: getElement("tally-rtl")
    }
    const entityElements = new Map()

    function getTallyGrid(direction) {
        return direction === "ltr" ? elements.tallyLtr : elements.tallyRtl
    }

    return {
        resetGame() {
            entityElements.clear()
            elements.entityLayer.replaceChildren()
            elements.tallyLtr.replaceChildren()
            elements.tallyRtl.replaceChildren()
            elements.countLtr.textContent = "0"
            elements.countRtl.textContent = "0"
            elements.foliageContainer.style.transform = "translateX(0)"
            document.documentElement.style.setProperty("--blur-amount", "0px")
            document.documentElement.style.setProperty("--ambient-tint", "rgba(0,0,0,0)")
            document.documentElement.style.setProperty("--sky-color", CLEAR_SKY_COLOR)
            elements.eventStatus.textContent = "Weather: Clear Day"
            elements.startButton.hidden = false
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

        showGameOver(description, recoveryAvailable) {
            elements.overlayTitle.textContent = "Game Over!"
            elements.overlayDescription.textContent = description
            elements.recoverButton.hidden = !recoveryAvailable
            elements.startButton.textContent = "Try Again"
            elements.startButton.hidden = false
            elements.overlay.style.display = "flex"
        },

        showRecoveryCountdown(secondsRemaining) {
            const suffix = secondsRemaining === 1 ? "" : "s"
            elements.overlayTitle.textContent = "Get Ready!"
            elements.overlayDescription.textContent = `Counting resumes in ${secondsRemaining} second${suffix}.`
            elements.overlay.style.display = "flex"
        },

        prepareRecovery() {
            elements.recoverButton.hidden = true
            elements.startButton.hidden = true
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
