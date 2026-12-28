# Reviewing ReplayLogger

[Home](../README.md) · [Source](../ReplayLogger.js) · [Synthetic checks](../tests/replay-logger.test.js)

MicaLovesKPOP owns release decisions. Keep originals and prior archives intact. The game supplies the input. This utility has no authority to move, rename or prune game files. Treat the optional game mode hint as untrusted text. A text log cannot reconstruct the replay.

Run `node --test tests/replay-logger.test.js` with Node.js 24. The checks use disposable fixtures. They cover changing input, restart, duplicate content, binary preservation, separate output and conflicts. The current candidate replaces automatic profile discovery and dated log names with explicit directories and content-based storage. Older archives stay separate.

Before recommending a Crashday build, compare manual saving with polling on copies from that build. Check rapid races, a long pause during a write, a full drive, playback of the restored copy and clean shutdown. Record the build, digest comparison, observed gaps and next check. No real-game compatibility, service installation or distribution rights are established by synthetic tests.

Use the General Project Rulebook v1.9 and Mica Labs Repository Design Standard 2.0 (Software and Mod or extension, cc0187264760). Review baseline 29e811d04c, 28 December 2026. Preserve upstream credits and verify reuse permission before redistribution.
