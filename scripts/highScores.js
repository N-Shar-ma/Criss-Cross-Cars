import { GAME_MODES } from "./gameModes.js"

const LEGACY_STORAGE_KEY = "criss-cross-cars.scores.v1"
const STORAGE_KEY = "criss-cross-cars.scores.v2"
const STORAGE_VERSION = 2

function createEmptyScoreRecord() {
    return {
        bestTime: 0,
        bestLtr: 0,
        bestRtl: 0
    }
}

function isValidScoreRecord(record) {
    return Boolean(
        record &&
        typeof record === "object" &&
        !Array.isArray(record) &&
        Number.isFinite(record.bestTime) &&
        record.bestTime >= 0 &&
        Number.isSafeInteger(record.bestLtr) &&
        record.bestLtr >= 0 &&
        Number.isSafeInteger(record.bestRtl) &&
        record.bestRtl >= 0
    )
}

function copyScoreRecord(record) {
    return {
        bestTime: record.bestTime,
        bestLtr: record.bestLtr,
        bestRtl: record.bestRtl
    }
}

export function loadHighScores() {
    const highScores = {
        [GAME_MODES.CLASSIC]: createEmptyScoreRecord(),
        [GAME_MODES.ZEN]: createEmptyScoreRecord()
    }

    try {
        const savedScores = window.localStorage.getItem(STORAGE_KEY)
        if (savedScores) {
            const parsedScores = JSON.parse(savedScores)
            if (
                !parsedScores ||
                typeof parsedScores !== "object" ||
                Array.isArray(parsedScores) ||
                parsedScores.version !== STORAGE_VERSION ||
                !isValidScoreRecord(parsedScores[GAME_MODES.CLASSIC]) ||
                !isValidScoreRecord(parsedScores[GAME_MODES.ZEN])
            ) {
                throw new Error("Saved high scores have an invalid format")
            }
            highScores[GAME_MODES.CLASSIC] = copyScoreRecord(parsedScores[GAME_MODES.CLASSIC])
            highScores[GAME_MODES.ZEN] = copyScoreRecord(parsedScores[GAME_MODES.ZEN])
            return highScores
        }

        const legacyScores = window.localStorage.getItem(LEGACY_STORAGE_KEY)
        if (legacyScores) {
            const parsedLegacyScores = JSON.parse(legacyScores)
            if (!isValidScoreRecord(parsedLegacyScores)) {
                throw new Error("Saved legacy high scores have an invalid format")
            }
            highScores[GAME_MODES.CLASSIC] = copyScoreRecord(parsedLegacyScores)
            saveHighScores(highScores)
        }
    } catch (error) {
        console.error("Unable to load saved high scores:", error)
    }

    return highScores
}

export function saveHighScores(highScores) {
    try {
        const payload = {
            version: STORAGE_VERSION,
            [GAME_MODES.CLASSIC]: copyScoreRecord(highScores[GAME_MODES.CLASSIC]),
            [GAME_MODES.ZEN]: copyScoreRecord(highScores[GAME_MODES.ZEN])
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch (error) {
        console.error("Unable to save high scores:", error)
    }
}
