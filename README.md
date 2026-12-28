# ReplayLogger

This experimental Node.js tool saves a copy of Crashday’s latest race replay and a short text log. It runs in the foreground. MicaLovesKPOP maintains this independent project.

**Keep a separate copy of important replays.** The [230624 beta source](https://github.com/MicaLovesKPOP/ReplayLogger/releases/tag/230624) moves the original. The [older script](https://github.com/MicaLovesKPOP/ReplayLogger/blob/29e811d04c17c7c99e77ad5bb6622efc054892a4/ReplayLogger.js) has an undefined log value and destructive cleanup. Neither is the candidate described here.

## Try it on copies

Use Node.js 24 and two existing, separate folders you control. Copy a test replay into the input folder as `_!lastracereplay!_.rpl`. Start in the repository root with these example folder names.

```text
node ReplayLogger.js "./sample-replays" "./sample-archive"
```

The first two matching observations are about ten seconds apart. Open the new archive folder and compare `replay.rpl` with the original. Its companion `event.log` records the file digest, byte count and a best-effort game mode hint. Stop with Ctrl+C. No service installation or username file is needed.

## Recover and check

Each distinct sequence of bytes gets its own folder named after its SHA-256 digest. Identical replays share one copy. A matching folder with missing or different files stops logging. Preserve that folder and retry with a fresh archive. Check the bytes before restoring a copy to a separate location. Keep replay contents private.

Polling can miss quick races or capture a paused partial write. The program reads whole files into memory. Watch free space and retain your own backups. [Review the checks and limits](docs/rulebook.md) before considering unattended use.

## Acknowledgements

Earlier work used Bing Chat and ChatGPT. Mekalori assisted with the replacement and its tests.
