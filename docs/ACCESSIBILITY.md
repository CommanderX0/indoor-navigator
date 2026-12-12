# Darb accessibility review

## Implemented in this code revision

- Visible keyboard focus is present for controls (`:focus-visible`).
- Main map is exposed as a labelled group with keyboard instructions.
- Map location markers are focusable buttons with place names as accessible labels. Tab reaches them; Enter/Space selects start/end in sequence.
- When the map itself has focus, arrow keys pan, `+`/`-` zoom and `Home` resets the view. Floor selection and zoom controls remain native buttons.
- Reduced-motion preference disables the animated route stroke.
- Muted text colour was darkened to improve contrast against light surfaces.
- Status/toast and relevant form feedback use live-region roles.

## Not yet certified / requires manual review

- No WCAG 2.2 AA conformance audit has been performed.
- Screen-reader flows must be tested with TalkBack on Android and NVDA/VoiceOver on desktop/mobile.
- Contrast must be measured for every state, including badges, report status colours, map markers and dark mode.
- The map editor has complex pointer interactions and still needs a keyboard-operable editing workflow.
- Validate focus order, dialog focus trapping/return, zoom at 200%, text scaling, Arabic RTL, touch target sizes and landscape orientation.
- Test with people who use screen readers, keyboard-only navigation and mobility aids. Automated source checks do not replace this.

## Manual test script

1. Use Tab/Shift+Tab only; confirm every interactive control has a visible focus indicator.
2. Focus the map, use arrow keys, `+`, `-`, `Home`, then Tab to a marker and press Enter/Space.
3. Select floors and verify the selected floor is conveyed visually and by the control name/state.
4. With TalkBack/NVDA enabled, inspect map instructions, place markers, route result, obstacle status and account dialogs.
5. Enable reduced motion and confirm the route line does not animate.
6. Check contrast and reflow at 200% zoom and a 320 CSS-pixel viewport.
7. Repeat in Arabic RTL, English LTR and device dark mode.
