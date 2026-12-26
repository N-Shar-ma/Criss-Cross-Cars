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
                !Number.isFinite(parsedScores.bestTime) ||
                !Number.isFinite(parsedScores.bestLtr) ||
                !Number.isFinite(parsedScores.bestRtl)
            ) {
                throw new Error("Saved high scores have an invalid format")
            }
            Object.assign(highScores, parsedScores)
        }
    } catch (error) {
        console.error("Unable to load saved high scores:", error)
    }

    return highScores
}

export function saveHighScores(highScores) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(highScores))
}
