# Artist brief — Criss-Cross-Cars watercolor art

## Goal and workflow

Create the watercolor artwork for a cozy, idyllic game viewed from inside a home, looking out through a window at a two-way country road. The player watches and counts passing cars. Please use the watercolor references I’ve already shared as the style guide; they take precedence over this description.

**Please work in approval stages:**

1. **Start with one rough, full-scene concept**—a sketch or loose painting showing the overall composition, mood, palette, window, sill/desk, notepads, landscape, road, foliage, and rough traffic. This is for agreeing on the overall vision, not a finished asset sheet. Please wait for my approval before developing individual assets.
2. Once the scene direction is approved, **propose the traffic and distraction designs as rough thumbnails/model sheets**. We’ll agree on the types and variations before you finalize those assets.
3. For any proposed optional elements or technical treatments below, **show the proposal first and get agreement before making the finished assets**.

## Must-have art

- **Outdoor background:** A wide watercolor landscape with sky, distant hills/trees, and a two-way road. Keep road and lane boundaries readable; moving traffic will be separate art, not painted into this background. Know that edges might be cropped based on the screen size for responsiveness.
- **Foreground foliage:** Separate foliage at the sides/top to frame the road view. The foliage needs to move independently: the game shifts it during wind events, moving the viewing gap by about 9% of screen width in either direction. Keep the road sightline open across that movement.
- **Window and sill:** Watercolor interior framing, including the window frame and sill, to establish the indoor viewpoint. Please propose a responsive construction: ideally repeatable/tileable center sections with end pieces/corners (a 9-slice-like approach where useful), so the frame and sill can adapt to different screen sizes without stretching the painted detail. A small mockup showing how the joins repeat would help us agree on the approach before final art.
- **Notepad:** A watercolor paper/notepad asset, **separate from the sill** so it can be positioned and resized independently. It can be reused for both directions. Leave the writing area clear: CSS will draw the live tally marks and labels on top. The paper itself should look painted.
- **Cars:** Plan for **four distinct car designs** in the initial set. They will move over the painted road, so supply each as an individual asset, not as part of the background. The game code handles positioning, scaling for near/far lanes, direction, transparency changes, etc; no other versions of a car are needed. The cars must still read clearly at their on-screen size. Ensure they look fine mirrored for opposite travel directions; do flag any design that needs a separately painted view.
- **Distractions:** Please propose **a believable distraction design** for me to choose/approve. A cyclist is one possibility, but if that is too intricate or doesn’t read clearly at game size, please suggest alternatives such as a pedestrian or dog walker (probably not since single frame gliding along wouldn't look right and 2 frames might be too much work) or biker. Don’t develop the final versions until we agree on the concepts. Each approved design should work moving in either direction (when mirrored).
- **Rain treatment proposal:** CSS blur alone won’t communicate falling rain. Please suggest a watercolor-compatible approach for visible raindrops—such as a separate overlay, animated/looping treatment, or another approach you think will work—and share a rough proposal / visual proof-of-concept before producing the final rain asset(s). The game can handle any animating in code; the art should be frames for the falling raindrops.

## What stays in code

The HUD, controls, buttons, interface text, counters, score badges, and tally marks remain HTML/CSS. Do not paint in words, numbers, controls, or a full-screen interface. Code also handles asset placement/resizing, traffic direction and counted transparent state, and event timing. **All non-background illustrations should have transparent backgrounds** so they can be layered over the scene; the outdoor background is the exception.

## Nice-to-haves (if you want to, propose and get approval first)

- **Two additional car designs** beyond the four required, to add variety to repeated traffic.
- **One additional distraction design** beyond the one agreed baseline design.
- A few alternate foliage shapes/poses that support subtle wind movement.
- A day/night colorway for the outdoor scene, if it fits the budget and approach.
- A couple of small objects on the sill—perhaps a houseplant or coffee mug—to add lived-in character. Please suggest options during the concept stage; we’ll agree on what belongs in the scene before you paint them.

## Technical handoff and readability

Please provide the editable layered source and named exports. Keep the landscape, foliage, window/sill, notepad, traffic, and any weather treatment as independently composable pieces where applicable. Transparent PNG is a suitable default for non-background assets. A wide landscape composition is the target, but the game fills responsive browser viewports, so avoid baking in a fixed screen size or UI. Code will handle scaling; the art should retain its character and remain recognizable at the small sizes used in play.

## Staged to-do list

- [ ] **1. Agree on the overall vision**
  - Share one rough full-scene concept.
  - Get approval before starting asset work.
- [ ] **2. Confirm the asset plan**
  - Show car thumbnails.
  - Propose a distraction design.
  - Propose a repeatable window-frame construction.
  - Propose a tileable sill construction.
  - Show a rain-effect proof of concept.
  - Confirm asset quantities.
  - Get approval before final art.
- [ ] **3. Create the must-have art**
  - Paint the background.
  - Paint the foliage.
  - Paint the window frame.
  - Paint the sill.
  - Paint the notepad.
  - Paint the approved cars.
  - Paint the approved distractions.
  - Produce the approved rain art.
  - Check asset readability at gameplay size.
- [ ] **4. Discuss optional additions**
  - Pitch extra car designs.
  - Pitch an extra distraction design.
  - Pitch foliage variations.
  - Pitch a day/night colorway.
  - Pitch sill objects.
  - Make only approved extras.
- [ ] **5. Deliver the final package**
  - Supply named exports.
  - Supply the editable layered source.