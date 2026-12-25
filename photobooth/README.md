# photoboothbooth — Portfolio Project 01 / v11.0

A film-lab-inspired browser photobooth with a scrapbook editor built with HTML, CSS and vanilla JavaScript. No backend, external libraries, image uploads to a server or paid APIs. All photo processing takes place locally.

## v11 — Film-lab interface

A deliberately restrained cream, charcoal and burgundy palette, flat layout, serif display type and straightforward control labels. The camera is the main focal point; the pop-up editor uses a neutral work surface, tab navigation and a persistent download footer. Dark mode uses warm charcoal. Cute illustrated stickers, seasonal themes and direct manipulation remain unchanged. The stylesheet is rewritten as one coherent responsive system rather than layering another theme over the old styles. No new dependencies.

## v10 — Scrapbook Studio and simpler stickers

The separate selected-sticker settings, position/rotation/size/opacity sliders, flip, duplication, layer controls and selection menu have been removed. Select a decoration directly on the strip; drag to move, use the corner handles to rotate, resize or remove, or tap blank space to deselect. Global search, categories, recent stickers, undo/redo and clear stickers remain. Clear stickers leaves custom text notes intact.

New in this version:
- Upload a personal PNG, WebP or JPEG sticker (up to 10 MB; rasterized to at most 640 pixels on the longest side, preserving alpha and aspect ratio).
- Scrapbook tab: place a custom note of up to 60 characters with four local font styles and a custom ink color. Text becomes a movable, rotatable, resizable decoration. To change the wording, remove the old note and add a new one.
- Doodle pen with ink and brush size, separate undo-stroke and clear-doodles actions. Draw using a mouse or touchscreen, then finish drawing to manipulate stickers. Strokes render below stickers and text; up to 150 strokes with 4,000 points per stroke.
- Gold, rose and pearl illustrated glitter clusters, placed like stickers.
- Four decorative photo frames (Polaroid, Lace, Scalloped and Film) plus None, applied to all photos via Strip style.
- PNG includes the entire decorated strip. GIF includes photo frames and decorations/doodles overlapping each photo, not the outer strip. All edits are local and session-only; the existing 60-decoration limit includes text and uploaded stickers. Retakes retain decorations.

## v9 original sticker collection

30 original transparent SVG stickers in Coquette, Kawaii critters, Doodle garden, Scrapbook and Christmas collections, alongside the 56 original emoji stickers (86 total). The Illustrated tab is the default, with All, Recent, category filters and search. Direct sticker controls work with the illustrations, which are embedded locally and rendered by the same canvas pipeline for preview and export. Handwritten-style notes contain preset phrases; they are not editable text (the v10 Scrapbook tab adds custom text separately). Native emoji and note lettering can vary slightly by browser fonts.

## v8 visual refresh

Pastel blush, cream and lavender palette, original inline SVG heart-camera artwork, rounded controls, soft gradients, scrapbook-style pop-up and a plum dark theme. Desktop capture controls sit beside the camera; smaller screens stack them below. Existing capture and editing logic and exported strip themes are preserved. No external fonts or assets are required.

## Run locally

1. Extract the ZIP and open the `photoboothbooth` folder in VS Code.
2. Open `index.html` with Live Server, or run `python -m http.server 8000` in the folder and visit `http://localhost:8000`.
3. The initial screen is the camera booth only. Enable your camera and start a session, or choose up to four images with Upload photos. The strip editor opens automatically after four successful captures or imports, and stops any active camera. Partial imports and canceled sessions remain in the booth.
   The editor opens as an in-page modal with a live preview and Strip style, Stickers, Photos and Scrapbook tabs. Close with × or Escape (when a selected sticker is focused, Escape first deselects it). Use Edit your strip to reopen without losing work. Retake clears the photos and returns to the camera or upload flow. Existing decorations are retained.
4. In the Photos tab, select an individual photo to adjust its filter, brightness, rotation or horizontal flip. Reset edits restores that photo's initial settings; Replace photo swaps it for a local file.
5. Open the Stickers tab in the pop-up editor. Browse all 86 stickers, search by name/category, or open Recent for your last 16 distinct stickers. Tap to add, drag to move. The selected sticker has direct × remove, ↻ rotate (drag or tap for 15°) and ↘ resize (drag or tap to enlarge up to the maximum) handles. Tap a blank spot to deselect; tap a decoration to select it again.
6. Use the Scrapbook tab to add custom notes, draw and add glitter. Choose decorative photo frames from Strip style. On the strip, use arrow keys (Shift for larger steps), Delete to remove, Escape to deselect. Ctrl/Command+Z undoes sticker edits, Ctrl/Command+Shift+Z or Ctrl/Command+Y redoes, outside text inputs. Drawing has its own undo-stroke button. Download a PNG or looping GIF.

## Features

- Mirrored camera preview, four-shot session, flash and retake.
- 3, 5 or 10 second countdowns; optional synthesized shutter sound (off by default).
- Local photo imports and per-photo replacements; no network transfer.
- Non-destructive per-photo edits: four filters, brightness 60–150%, 90° rotation, horizontal flip and reset. Photos are center-cropped to 4:3; rotating may crop more of the original.
- Three PNG layouts: classic vertical (888 × 2692), grid (1712 × 1444), horizontal (3360 × 820).
- 18 solid strip colors plus custom color, 12 theme presets (including Christmas Cheer, Candy Cane and Snow Day), three border styles, custom caption, optional session date and 56 emoji stickers plus 30 original illustrated stickers with free placement, direct resizing, rotation and deletion.
- Canvas preview and PNG download use the same renderer, including deterministic theme patterns. Theme selection sets a default strip color and border; either can be changed afterward. Festive presets open the Christmas sticker category. Selection handles are not exported.
- GIF: four edited photos in sequence, 400 × 300 pixels, 650 ms per frame, infinite loop. Stickers are included where they overlap a photo; stickers on the frame, strip borders, captions and dates are not. Uses a fixed 256-color RGB332 palette, so GIF colors are less faithful than the PNG. No external encoder.
- Light/dark mode, with theme preference saved locally when storage is available. Photos and sticker placement are not persisted. Sticker positions are relative to the full strip; changing layout preserves relative positions rather than photo attachment. Retakes keep your decorations. The emoji collection uses native emoji, so its appearance varies by device/font; vector artwork is consistent apart from note lettering. Up to 60 sticker/text decorations can be placed; sticker edges may be clipped at strip boundaries.

- Sticker history and recently used stickers are session-only (not saved across refresh). Undo/redo covers sticker edits, not theme, layout or photo changes.

## Browser requirements

Camera requires HTTPS or localhost, a supported browser and permission. A phone on an ordinary HTTP LAN address may not be able to access its camera. Image imports depend on browser decoding support (JPEG, PNG and WebP are typical; HEIC may not work). Imported images are downscaled to at most 1600 pixels on their longest edge. Canvas 2D filter support varies across browsers. Audio requires a supported Web Audio API and user interaction. Photos remain in memory until reset, a new session, or page refresh. The camera stops after the fourth photo, when the editor opens, when Turn off is clicked or on page exit. The Retake action requests camera access again for camera sessions. The dialog fills the screen on smaller devices.

## Files

- `index.html` — page structure and controls
- `style.css` — responsive layout and themes
- `script.js` — camera, local imports, editing, rendering, sound and downloads
- `gif.js` — dependency-free GIF89a encoder
- `sticker-art.js` — self-contained illustrated SVG sticker collection and image cache

## Verification

v11 passed JavaScript syntax checks and in-memory Chromium regression tests for upload-to-editor, 86 stickers, drag, keyboard rotate/resize, removal/undo, custom transparent stickers, text, glitter, doodles, Christmas and photo frames, pixel-identical PNG previews/exports in all three layouts, and looping four-frame GIF export. Main page widths 320, 375, 768 and 1024px and modal widths 320, 375 and 768px passed horizontal overflow checks; desktop screenshots captured at 1280px. Dark mode toggle passed. Screenshots use synthetic photo placeholders. Physical webcam access, real touchscreen interaction, other browsers and deployment are not verified in this release.

v10 passed in-memory Chromium tests for upload-to-editor, all 86 built-in stickers, removal of old settings controls, pointer drag, keyboard rotate/resize, direct removal and undo, transparent PNG sticker import, custom text, glitter, doodle drawing and undo, photo frames, Christmas themes, pixel-identical preview/PNG in all three layouts, four-frame looping GIF, and horizontal overflow checks at 320, 375 and 768 pixels. No uncaught page errors. Screenshots use synthetic sample images. Actual webcam, physical touch devices, additional browsers and public deployment remain unverified for v10.

v9 passed JavaScript syntax and in-memory Chromium tests: all 30 illustrations decoded with transparency and readable canvas pixels; 86 total stickers, illustrated/Christmas categories and search; mixed emoji and illustrated placement; pointer dragging, keyboard rotation and resize handles, duplication, undo/redo and flip; exact PNG preview/export equality in all three layouts; four-frame looping GIF; 375px modal horizontal overflow check. No uncaught page errors in this test. Actual webcam, physical touch devices and additional browsers remain unverified for v9.

v8 passed JavaScript syntax and in-memory Chromium regression tests for partial/full upload, simulated camera and cancellation, automatic dialog, retake, editor tabs, sticker drag and history, per-photo rotation, PNG pixel equality in all three layouts and GIF decoding. Main screen and modal horizontal overflow checked at viewport widths from 320 to 1280px; dark mode switching verified. Screenshots use synthetic sample images. Physical devices, cross-browser behavior and deployment still require verification.

v7 syntax and in-memory Chromium tests passed: editor hidden initially; partial uploads remain in the booth; fourth upload and fourth simulated camera capture open the modal; cancel does not open it; camera stops on completion; camera retake restarts the simulated stream; close/reopen preserves edits; Escape closes; tab navigation, festive stickers, drag, undo/redo, per-photo rotation, PNG pixel equality in all three layouts, GIF frame decoding and 375px modal overflow checks. Localhost navigation is blocked by the test environment; simulated video uses a canvas stream and a shortened countdown. Real webcam permissions, mobile touch interaction in the new modal, other browsers and public deployment remain unverified.

Earlier verification (v6):

v6 JavaScript syntax and in-memory Chromium regression tests passed: all 12 distinct themes, custom color, festive palette, direct mouse resize/rotation/removal, drag and keyboard movement, exact PNG preview/export equality across all three layouts, four-frame GIF, dark mode, 320/375/768px overflow checks and emulated touch tap/drag resize, rotation and removal. New tests passed for search, All/Recent, undo/redo of addition, drag and opacity, keyboard shortcut, flip, duplication, layer order, appearance reset, reselection, clear/restore, and PNG/GIF exports. Physical webcam permissions, audible playback and cross-browser/device compatibility still require real-device testing. Not deployed.

## Next phase

Accessibility and cross-device testing, performance polish, HTTPS hosting, and integration into the main portfolio as Project 01.
