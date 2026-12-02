# Security Specification — Essential Wish Firestore Rules

## 1. Data Invariants
1. A `Wish` document at `/wishes/{wishId}` must have a valid alphanumeric/underscore/hyphen ID (`10..64` chars) and strictly match all 13 required keys (`name`, `age`, `theme`, `msg`, `from`, `world`, `sound`, `intensity`, `gift`, `secret`, `games`, `photoCount`, `createdAt`) with no shadow fields.
2. `Wish` string fields are bounded (`name <= 48`, `msg <= 480`, `from <= 48`, `secret <= 160`, enum fields `<= 32`), `age` is an integer `1..99`, `photoCount` is an integer `0..6`, and `createdAt == request.time`.
3. Collection listing (`list`) is denied on both `/wishes` and `/wishes/{wishId}/photos` so wishes cannot be enumerated or scraped. Only direct `get` by capability `wishId` is permitted.
4. `Wish` and `WishPhoto` documents are immutable (`update` and `delete` are denied).
5. A `WishPhoto` document at `/wishes/{wishId}/photos/{photoIdx}` cannot exist without its parent `/wishes/{wishId}` existing before or atomically in the same batch (`exists(...) || existsAfter(...)`), must have `photoIdx` in `['0','1','2','3','4','5']` matching `index`, `src` matching a safe image data URI or `https?://` URL within `10..360000` chars, and `createdAt == request.time`.

## 2. Adversarial "Dirty Dozen" Payloads
1. **Collection list scrape**: `list` on `/wishes` -> `PERMISSION_DENIED`.
2. **Photo list scrape**: `list` on `/wishes/{wishId}/photos` -> `PERMISSION_DENIED`.
3. **ID poisoning**: `create` `/wishes/a` (too short) or `/wishes/bad$id` or 200-char ID -> `PERMISSION_DENIED`.
4. **Shadow field injection**: `create` `/wishes/{wishId}` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Missing required field**: `create` `/wishes/{wishId}` omitting `secret` or `photoCount` -> `PERMISSION_DENIED`.
6. **Oversized string DoS**: `create` `/wishes/{wishId}` with 5000-char `msg` -> `PERMISSION_DENIED`.
7. **Forged timestamp**: `create` `/wishes/{wishId}` with past/client `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Out-of-range age/photoCount**: `create` `/wishes/{wishId}` with `age: 200` or `photoCount: 99` -> `PERMISSION_DENIED`.
9. **Unauthorized update / tamper**: `update` `/wishes/{wishId}` changing `msg` -> `PERMISSION_DENIED`.
10. **Unauthorized delete**: `delete` `/wishes/{wishId}` -> `PERMISSION_DENIED`.
11. **Orphan photo write**: `create` `/wishes/nonexistent/photos/0` without parent wish -> `PERMISSION_DENIED`.
12. **Unsafe SVG / javascript URI in photo**: `create` `/wishes/{wishId}/photos/0` with `src: "data:image/svg+xml;base64,..."` or `"javascript:alert(1)"` -> `PERMISSION_DENIED`.
