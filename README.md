# Criss-Cross-Cars
A casual endless reflex game where you count cars criss-crossing the road visible from an idyllic window

## Run locally

This game uses browser ES modules, so serve the project over HTTP instead of opening `index.html` directly:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Controls

- Left-to-right cars: press **S** for tallies 1–4 or **D** for the fifth slash; on touch screens, swipe vertically (1–4) or diagonally (5th) on the left half.
- Right-to-left cars: press **K** for tallies 1–4 or **J** for the fifth slash; on touch screens, swipe vertically (1–4) or diagonally (5th) on the right half.
- The game fills its host frame. Use a landscape-sized embed or window for the intended layout.
