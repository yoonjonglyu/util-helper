# Changelog

Notable changes to isa-util are documented here.

## Unreleased

### Fixed

- **FlushQueue:** A debounce that expires during an active flush now schedules a follow-up batch without waiting for another edit. Newer debounces take precedence; cancelling the last queued item clears its scheduled work. Job and callback failures no longer poison the queue or release it before the active batch finishes. ([#13](https://github.com/yoonjonglyu/util-helper/issues/13))
- Thanks to [@ma3203947426](https://github.com/ma3203947426) for independently identifying the bug, providing a clear reproduction and proposing a patch and regression test. The fix incorporates that regression scenario and expands coverage.
