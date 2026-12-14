# Daphne Analytics — development and acceptance rules

## Mandatory preflight for every Daphne-related development / support conversation
1. Read the newest GitHub Issues in this repository, including "Acceptance diagnostic report" issues, and recent comments in Issue #1. Do this without asking the owner to repeat or describe their test.
2. Identify the newest report's build version and timestamps; compare with the current main source. Do not assume the deployed Pages version equals main.
3. Report the actual observed metrics, blockers, and differences between offline checks and live acceptance. If the newest report is missing, state that no new report was found.
4. Use the existing recorded gameplay as the primary regression dataset before requesting additional live tests. Do not repeatedly ask the owner to play for several minutes to debug an unchanged failure. Ask for a short targeted live test only when a new testable change or a genuinely missing live datum requires it.
5. Preserve the fixed public entrance https://saveme445.github.io/Wizardry-Variant-Daphane-Analysis/ and keep unverified functions clearly marked as diagnostic only.
6. Never put personal screenshots, raw OCR, window identifiers, player names, credentials or tokens into public diagnostic logs. Only opt-in sanitized telemetry. Do not claim cloud data collection, automatic chest aggregation, or leaderboard is ready until validated.
7. No generated AI API for capture/OCR; prefer lightweight conventional image processing and OCR. Avoid background polling promises: checking happens when a related conversation is active.

## Current priority
User explicitly prioritizes chest recognition and automatic recording of all items, with dynamic per-chest/per-run pivot and unread preservation. v0.4.0-alpha selected-frame regression passed; live and unseen OCR pending. Defer timing, minimap, battle, resource tracking, leaderboards, and community aggregation. Check latest Issues and diagnostics before each turn; do not require repeated long tests. Only short chest-specific acceptance after substantive change. Preserve fixed entrance.
