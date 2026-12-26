# Bugs

Something that was built and doesn't work as the PRD says. Risks and unanswered questions go in [issues.md](issues.md).

## Open

None.

## Fixed

### BUG-1: An invisible "null" character in a text field caused a server error
- Found: Dec 26, 2026, by a test that sends nasty input to every field
- Severity: Low. It is hard to type, but an offline order with it in a note would be retried forever
- Steps: 1. Send an order with the character U+0000 in a note
- Expected: the order is saved, or refused with a reason
- Actual: "Something went wrong", status 500
- Cause: PostgreSQL can't store that character in text
- Fix and test: it is removed from every text the API receives. `tests/access.test.ts`

## Template

Copy this under "Open". Move it to "Fixed" when a test proves the fix.

```text
### BUG-1: Short title
- Found: date, screen, device
- Severity: High (loses data, wrong money or stock, security), Medium (feature broken), Low (looks wrong)
- Steps: 1. ... 2. ... 3. ...
- Expected:
- Actual:
- Cause:
- Fix and test:
```
