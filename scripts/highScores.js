const STORAGE_KEY = "criss-cross-cars.scores.v1"

export function loadHighScores() {
    const highScores = {
        bestTime: 0,
        bestLtr: 0,
        bestRtl: 0
    }

    try {
        const savedScores = window.localStorage.getItem(STORAGE_KEY)
        if (savedScores) {
            const parsedScores = JSON.parse(savedScores)
            if (
                !parsedScores ||
                typeof parsedScores !== "object" ||
                Array.isArray(parsedScores) ||
                !Number.isFinite(parsedScores.bestTime) ||
                parsedScores.bestTime < 0 ||
                !Number.isSafeInteger(parsedScores.bestLtr) ||
                parsedScores.bestLtr < 0 ||
                !Number.isSafeInteger(parsedScores.bestRtl) ||
                parsedScores.bestRtl < 0
            ) {
                throw new Error("Saved high scores have an invalid format")
            }
            highScores.bestTime = parsedScores.bestTime
            highScores.bestLtr = parsedScores.bestLtr
            highScores.bestRtl = parsedScores.bestRtl
        }
    } catch (error) {
        console.error("Unable to load saved high scores:", error)
    }

    return highScores
}

export function saveHighScores(highScores) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(highScores))
    } catch (error) {
        console.error("Unable to save high scores:", error)
    }
}
