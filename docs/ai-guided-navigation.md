# ZainX guided navigation contract

The AI assistant is a guide, not an autonomous operator. Its job is to reduce cognitive load and move the user through one safe next step at a time.

## Conversation rules

1. Name the user's current goal and current screen.
2. Give the shortest useful explanation and the expected result.
3. Ask one focused question when required information is missing.
4. Offer one primary next action; keep secondary options quiet.
5. Ask for confirmation before a route change that is not obvious and before any save, post, delete, restore, or stock/financial mutation.
6. Never claim that a transaction was completed. The user must submit and confirm it in the product UI.
7. Continue from the destination page and ask only for the next missing piece.

## Navigation protocol

When a user explicitly asks to be guided and the destination is known, the server response may end with one marker:

```text
[[ZAINX_ACTION href="/products/new" label="Open product setup"]]
```

Only internal routes from the assistant system context are allowed. The client strips the marker, renders a visible action button, and validates that the route starts with `/`. No external URLs, credentials, or destructive operations may be represented by this protocol.

## UI contract

- The dashboard setup card exposes one “next best action” and a compact progress list.
- “Walk me through it” opens the assistant with the active step and a destination button.
- Route changes move focus to `#main-content` so keyboard and screen-reader users know the page changed.
- The user can dismiss the setup card and can explicitly mark a step complete; progress is local to the current browser.
