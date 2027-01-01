import { GAME_MODES } from "./gameModes.js"
import { saveHighScores } from "./highScores.js"

const VALID_GAME_MODES = new Set(Object.values(GAME_MODES))
const CAR_COLORS = Object.freeze(["#c0392b", "#2980b9", "#d4ac0d", "#ecf0f1", "#8e44ad", "#16a085"])
const TIME_DISPLAY_DECIMAL_PLACES = 1
const MILLISECONDS_PER_SECOND = 1000
const RESUME_COUNTDOWN_SECONDS = 3
const RESUME_COUNTDOWN_STEP_MS = 1000
const TALLY_SET_SIZE = 5
const MIN_SWIPE_DISTANCE = 36
const MIN_DIAGONAL_SWIPE_DISTANCE = 24
const SWIPE_AXIS_RATIO = 0.5
const MIN_DIAGONAL_AXIS_RATIO = 0.33
const SWIPE_FEEDBACK_SIZE_MULTIPLIER = 1.5
const SWIPE_FEEDBACK_SIZE_RATIOS = Object.freeze({
    vertical: Object.freeze({ minimum: 0.18, maximum: 0.34 }),
    diagonal: Object.freeze({ minimum: 0.12, maximum: 0.28 })
})
const GAP_VISIBLE_MIN_X = 0.244444
const GAP_VISIBLE_MAX_X = 0.755556
const LTR_MISS_X = 0.766667
const RTL_MISS_X = 0.233333
const LTR_OFFSCREEN_X = -0.166667
const RTL_OFFSCREEN_X = 1.111111

export function createGame(view, highScores) {
    const state = {
        mode: GAME_MODES.CLASSIC,
        running: false,
        startTime: 0,
        elapsed: 0,
        entities: [],
        counts: { ltr: 0, rtl: 0 },
        spawnTimer: 0,
        eventTimer: 0,
        isRushHour: false,
        isNight: false,
        gapOffsetX: 0,
        pendingRecovery: null,
        isPaused: false,
        resumeCountdownRemainingMs: null,
        resumeCountdownStartedAt: null,
        resumeCountdownTimeout: null,
        resumeCountdownPausedForVisibility: false,
        nextEntityId: 0
    }
    let lastFrame = 0
    let activePointerId = null
    let touchStartPosition = null

    function isZenMode() {
        return state.mode === GAME_MODES.ZEN
    }

    function startGame(mode = state.mode) {
        const INITIAL_SPAWN_DELAY_SECONDS = 1
        const INITIAL_EVENT_DELAY_SECONDS = 8

        if (state.isPaused) {
            state.isPaused = false
            startResumeCountdown()
            return
        }

        clearResumeCountdown()

        state.mode = VALID_GAME_MODES.has(mode) ? mode : GAME_MODES.CLASSIC
        state.running = true
        state.isPaused = false
        state.startTime = performance.now()
        state.elapsed = 0
        state.entities = []
        state.counts = { ltr: 0, rtl: 0 }
        state.spawnTimer = INITIAL_SPAWN_DELAY_SECONDS
        state.eventTimer = INITIAL_EVENT_DELAY_SECONDS
        state.isRushHour = false
        state.isNight = false
        state.gapOffsetX = 0
        state.pendingRecovery = null
        activePointerId = null
        touchStartPosition = null

        view.resetGame(state.mode)
        view.updateHighScores(highScores[state.mode])
        view.hideOverlay()
        lastFrame = performance.now()
        requestAnimationFrame(gameLoop)
    }

    function endGame(reason, direction = null, forgivenEntity = null) {
        state.running = false
        state.isPaused = false
        clearResumeCountdown()
        const modeScores = highScores[state.mode]
        modeScores.bestTime = Math.max(modeScores.bestTime, state.elapsed)
        modeScores.bestLtr = Math.max(modeScores.bestLtr, state.counts.ltr)
        modeScores.bestRtl = Math.max(modeScores.bestRtl, state.counts.rtl)
        saveHighScores(highScores)
        view.updateHighScores(modeScores)

        state.pendingRecovery = direction && state.counts[direction] >= TALLY_SET_SIZE
            ? { direction, forgivenEntity }
            : null
        view.showGameOver({
            reason,
            elapsed: state.elapsed,
            counts: { ...state.counts },
            recoveryDirection: state.pendingRecovery?.direction ?? null,
            recoveryTallyCost: state.pendingRecovery ? TALLY_SET_SIZE : null
        }, state.mode)
    }

    function tradeTallySet() {
        const recovery = state.pendingRecovery
        if (!recovery || state.running) return

        const { direction, forgivenEntity } = recovery
        state.counts[direction] -= TALLY_SET_SIZE
        view.clearTallySet(direction)
        view.updateCount(direction, state.counts[direction])

        if (forgivenEntity) {
            view.removeEntity(forgivenEntity.id)
            state.entities = state.entities.filter(entity => entity !== forgivenEntity)
        }
        state.entities = state.entities.filter(entity => {
            if (entity.type !== "car") return true

            view.removeEntity(entity.id)
            return false
        })

        state.pendingRecovery = null
        view.prepareRecovery()
        startResumeCountdown()
    }

    function clearResumeCountdown() {
        if (state.resumeCountdownTimeout !== null) {
            clearTimeout(state.resumeCountdownTimeout)
            state.resumeCountdownTimeout = null
        }
        state.resumeCountdownRemainingMs = null
        state.resumeCountdownStartedAt = null
        state.resumeCountdownPausedForVisibility = false
    }

    function finishResumeCountdown() {
        clearResumeCountdown()
        state.startTime = performance.now() - state.elapsed * MILLISECONDS_PER_SECOND
        lastFrame = performance.now()
        state.running = true
        state.isPaused = false
        view.showPauseButton()
        view.hideOverlay()
        requestAnimationFrame(gameLoop)
    }

    function scheduleResumeCountdown() {
        if (
            state.resumeCountdownRemainingMs === null ||
            state.resumeCountdownTimeout !== null
        ) return
        if (document.hidden) {
            state.resumeCountdownPausedForVisibility = true
            return
        }

        const remainingMs = state.resumeCountdownRemainingMs
        state.resumeCountdownStartedAt = performance.now()
        view.showRecoveryCountdown(Math.ceil(remainingMs / MILLISECONDS_PER_SECOND))
        state.resumeCountdownTimeout = setTimeout(() => {
            state.resumeCountdownTimeout = null
            state.resumeCountdownRemainingMs = Math.max(
                0,
                remainingMs - (performance.now() - state.resumeCountdownStartedAt)
            )
            state.resumeCountdownStartedAt = null
            if (document.hidden) {
                state.resumeCountdownPausedForVisibility = true
                return
            }
            if (state.resumeCountdownRemainingMs === 0) {
                finishResumeCountdown()
                return
            }
            scheduleResumeCountdown()
        }, Math.min(remainingMs, RESUME_COUNTDOWN_STEP_MS))
    }

    function startResumeCountdown(secondsRemaining = RESUME_COUNTDOWN_SECONDS) {
        state.resumeCountdownRemainingMs = secondsRemaining * MILLISECONDS_PER_SECOND
        state.resumeCountdownPausedForVisibility = false
        scheduleResumeCountdown()
    }

    function pauseGame() {
        if (!state.running) return

        state.elapsed = (performance.now() - state.startTime) / MILLISECONDS_PER_SECOND
        state.running = false
        state.isPaused = true
        view.showPaused()
    }

    function handleVisibilityChange(isHidden) {
        if (isHidden) {
            if (state.running) {
                pauseGame()
                return
            }
            if (state.resumeCountdownTimeout !== null) {
                clearTimeout(state.resumeCountdownTimeout)
                state.resumeCountdownTimeout = null
                state.resumeCountdownRemainingMs = Math.max(
                    0,
                    state.resumeCountdownRemainingMs -
                        (performance.now() - state.resumeCountdownStartedAt)
                )
                state.resumeCountdownStartedAt = null
                state.resumeCountdownPausedForVisibility = true
            }
            return
        }

        if (state.resumeCountdownPausedForVisibility) {
            if (state.resumeCountdownRemainingMs === 0) {
                finishResumeCountdown()
                return
            }
            state.resumeCountdownPausedForVisibility = false
            scheduleResumeCountdown()
        }
    }

    function handleInput(direction, isSlashStroke, inputMethod) {
        if (isZenMode() && isSlashStroke) return

        view.setInputMethod(inputMethod)

        const nextCount = state.counts[direction] + 1
        if (!isZenMode()) {
            const expectsSlash = nextCount % TALLY_SET_SIZE === 0
            if (isSlashStroke !== expectsSlash) {
                const swipeSide = direction === "ltr" ? "left" : "right"
                const expectedControl = inputMethod === "touch"
                    ? expectsSlash
                        ? `a diagonal swipe on the ${swipeSide} half`
                        : `a vertical swipe on the ${swipeSide} half`
                    : expectsSlash
                        ? `a SLASH (${direction === "ltr" ? "D" : "J"})`
                        : `a vertical line (${direction === "ltr" ? "S" : "K"})`
                const directionLabel = direction === "ltr" ? "Left → Right" : "Right → Left"
                const errorMessage = expectsSlash
                    ? `Wrong stroke! Every ${TALLY_SET_SIZE}th car going ${directionLabel} needs ${expectedControl}.`
                    : `Wrong stroke! Use ${expectedControl} for cars 1–${TALLY_SET_SIZE - 1} going ${directionLabel}.`
                endGame(errorMessage, direction)
                return
            }
        }

        const visibleMin = GAP_VISIBLE_MIN_X + state.gapOffsetX
        const visibleMax = GAP_VISIBLE_MAX_X + state.gapOffsetX
        const targetCar = state.entities.find(entity =>
            entity.type === "car" &&
            entity.direction === direction &&
            !entity.counted &&
            entity.x + entity.width > visibleMin &&
            entity.x < visibleMax
        )
        if (!targetCar) {
            const directionLabel = direction === "ltr" ? "Left → Right" : "Right → Left"
            endGame(`You tallied a ${directionLabel} car when none was in the gap!`, direction)
            return
        }

        targetCar.counted = true
        state.counts[direction] = nextCount
        view.updateEntity(targetCar)
        view.updateCount(direction, nextCount)
        view.renderTallyMark(direction, nextCount, TALLY_SET_SIZE)
    }

    function handleKeyDown(event) {
        if (!state.running) return

        const key = event.key.toLowerCase()
        if (key === "p") {
            pauseGame()
        } else if (key === "s") {
            handleInput("ltr", false, "keyboard")
        } else if (key === "d" && !isZenMode()) {
            handleInput("ltr", true, "keyboard")
        } else if (key === "k") {
            handleInput("rtl", false, "keyboard")
        } else if (key === "j" && !isZenMode()) {
            handleInput("rtl", true, "keyboard")
        }
    }

    function handlePointerDown(event) {
        if (!state.running || event.pointerType !== "touch") return

        if (!event.isPrimary) {
            activePointerId = null
            touchStartPosition = null
            return
        }

        activePointerId = event.pointerId
        touchStartPosition = view.getInputPosition(event.clientX, event.clientY)
    }

    function handlePointerUp(event) {
        if (event.pointerType !== "touch" || event.pointerId !== activePointerId) return

        const startPosition = touchStartPosition
        activePointerId = null
        touchStartPosition = null
        if (!startPosition || !state.running) return

        const endPosition = view.getInputPosition(event.clientX, event.clientY)
        const deltaX = (endPosition.x - startPosition.x) * endPosition.width
        const deltaY = (endPosition.y - startPosition.y) * endPosition.height
        const absoluteX = Math.abs(deltaX)
        const absoluteY = Math.abs(deltaY)

        let isSlash
        if (absoluteX <= absoluteY * SWIPE_AXIS_RATIO) {
            isSlash = false
        } else if (
            absoluteY >= absoluteX * MIN_DIAGONAL_AXIS_RATIO &&
            absoluteX >= absoluteY * SWIPE_AXIS_RATIO
        ) {
            isSlash = true
        } else {
            return
        }
        if (isSlash && isZenMode()) return

        const minimumSwipeDistance = isSlash
            ? MIN_DIAGONAL_SWIPE_DISTANCE
            : MIN_SWIPE_DISTANCE
        if (Math.hypot(deltaX, deltaY) < minimumSwipeDistance) return

        const direction = startPosition.x < 0.5 ? "ltr" : "rtl"
        const feedbackType = isSlash ? "diagonal" : "vertical"
        const feedbackSizeRatios = SWIPE_FEEDBACK_SIZE_RATIOS[feedbackType]
        const swipeSize = isSlash ? Math.hypot(absoluteX, absoluteY) : absoluteY
        const viewportSize = isSlash ? startPosition.width : startPosition.height
        const feedbackSize = Math.min(
            Math.max(
                swipeSize * SWIPE_FEEDBACK_SIZE_MULTIPLIER,
                viewportSize * feedbackSizeRatios.minimum
            ),
            viewportSize * feedbackSizeRatios.maximum
        )
        const feedbackPosition = {
            x: (startPosition.x + endPosition.x) / 2,
            y: (startPosition.y + endPosition.y) / 2
        }
        const feedbackAngle = Math.atan2(deltaY, deltaX) * 180 / Math.PI
        view.showSwipeFeedback(feedbackType, feedbackSize, feedbackPosition, feedbackAngle)
        handleInput(direction, isSlash, "touch")
    }

    function handlePointerCancel(event) {
        if (event.pointerId !== activePointerId) return

        activePointerId = null
        touchStartPosition = null
    }

    function spawnEntity() {
        const DIRECTION_CHANCE = 0.5
        const DISTRACTION_CHANCE = 0.22
        const DISTRACTION_WIDTH = 0.026667
        const CAR_WIDTH = 0.083333
        const FAR_CAR_SIZE_RATIO = 0.92
        const DISTRACTION_SPEED = 0.105556
        const NORMAL_CAR_SPEED = 0.233333
        const RUSH_CAR_SPEED = 0.344444
        const SPEED_JITTER = 0.027778
        const LTR_SPAWN_X = -0.1
        const RTL_SPAWN_X = 1.0222

        const direction = Math.random() < DIRECTION_CHANCE ? "ltr" : "rtl"
        const isDistraction = Math.random() < DISTRACTION_CHANCE
        const type = isDistraction ? "distraction" : "car"
        const width = isDistraction
            ? DISTRACTION_WIDTH
            : CAR_WIDTH * (direction === "rtl" ? FAR_CAR_SIZE_RATIO : 1)
        const x = direction === "ltr" ? LTR_SPAWN_X : RTL_SPAWN_X
        const baseSpeed = isDistraction
            ? DISTRACTION_SPEED
            : (state.isRushHour ? RUSH_CAR_SPEED : NORMAL_CAR_SPEED)
        const speed = baseSpeed + (Math.random() * SPEED_JITTER * 2 - SPEED_JITTER)
        const entity = {
            id: state.nextEntityId,
            direction,
            type,
            x,
            width,
            speed,
            counted: false,
            color: isDistraction ? null : CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)]
        }
        state.nextEntityId += 1
        state.entities.push(entity)
        view.createEntity(entity)
    }

    function triggerRandomEvent() {
        const EVENT_TYPES = Object.freeze(["wind", "rain", "rush", "daynight", "clear"])
        const WIND_OFFSET_RANGE = 0.177778
        const WIND_MAX_OFFSET = 0.088889

        const eventType = EVENT_TYPES[Math.floor(Math.random() * EVENT_TYPES.length)]
        state.isRushHour = false
        view.beginWeatherEvent()

        if (eventType === "wind") {
            state.gapOffsetX = Math.random() * WIND_OFFSET_RANGE - WIND_MAX_OFFSET
        } else if (eventType === "rush") {
            state.isRushHour = true
        } else if (eventType === "daynight") {
            state.isNight = !state.isNight
        }

        view.showWeatherEvent(eventType, state)
    }

    const NORMAL_MIN_SPAWN_GAP_SECONDS = 1.4
    const NORMAL_MAX_SPAWN_GAP_SECONDS = 2.6
    const RUSH_MIN_SPAWN_GAP_SECONDS = 0.85
    const RUSH_MAX_SPAWN_GAP_SECONDS = 1.6
    const FIRST_RANDOM_EVENT_DELAY_SECONDS = 9
    const RANDOM_EVENT_DELAY_VARIANCE_SECONDS = 5

    function gameLoop(now) {

        if (!state.running) return

        const deltaSeconds = (now - lastFrame) / MILLISECONDS_PER_SECOND
        lastFrame = now
        state.elapsed = (now - state.startTime) / MILLISECONDS_PER_SECOND
        view.updateTime(state.elapsed)

        state.spawnTimer -= deltaSeconds
        if (state.spawnTimer <= 0) {
            spawnEntity()
            const minGap = state.isRushHour ? RUSH_MIN_SPAWN_GAP_SECONDS : NORMAL_MIN_SPAWN_GAP_SECONDS
            const maxGap = state.isRushHour ? RUSH_MAX_SPAWN_GAP_SECONDS : NORMAL_MAX_SPAWN_GAP_SECONDS
            state.spawnTimer = minGap + Math.random() * (maxGap - minGap)
        }

        state.eventTimer -= deltaSeconds
        if (state.eventTimer <= 0) {
            triggerRandomEvent()
            state.eventTimer = FIRST_RANDOM_EVENT_DELAY_SECONDS + Math.random() * RANDOM_EVENT_DELAY_VARIANCE_SECONDS
        }

        const gapPastRight = LTR_MISS_X + state.gapOffsetX
        const gapPastLeft = RTL_MISS_X + state.gapOffsetX
        for (let index = state.entities.length - 1; index >= 0; index -= 1) {
            const entity = state.entities[index]
            entity.x += (entity.direction === "ltr" ? 1 : -1) * entity.speed * deltaSeconds
            view.updateEntity(entity)

            if (entity.type === "car" && !entity.counted) {
                if (entity.direction === "ltr" && entity.x > gapPastRight) {
                    endGame("You missed counting a Left → Right car!", entity.direction, entity)
                    return
                }
                if (entity.direction === "rtl" && entity.x + entity.width < gapPastLeft) {
                    endGame("You missed counting a Right → Left car!", entity.direction, entity)
                    return
                }
            }

            if (entity.x > RTL_OFFSCREEN_X || entity.x < LTR_OFFSCREEN_X) {
                view.removeEntity(entity.id)
                state.entities.splice(index, 1)
            }
        }

        requestAnimationFrame(gameLoop)
    }

    return {
        start: startGame,
        pause: pauseGame,
        handleVisibilityChange,
        handleKeyDown,
        handlePointerDown,
        handlePointerUp,
        handlePointerCancel,
        tradeTallySet
    }
}
