# Realtime Systems Audit — Tequila High Club

## Architecture Overview

All realtime communication uses a single WebSocket server at `/ws` path, sharing the same HTTP server as Express. The `ws` library handles the server-side WebSocket protocol.

**Connection flow:**
1. Client connects to `ws(s)://<host>/ws`
2. Client sends `{ type: 'auth', userId: <number> }` to authenticate
3. Server stores the WebSocket in `wsClients` Map (userId → WebSocket)
4. Server responds with `{ type: 'auth_success', userId }`
5. Server updates `user_presence` table and broadcasts `presence_update` to followers

**Reconnection strategy (client):**
- Exponential backoff starting at 1s, max 30s (useWebSocket) / 15s (useLiveStream)
- `intentionalCloseRef` flag prevents reconnect on component unmount
- Reconnect counter resets on successful open

**Memory safety:**
- `useEffect` cleanup calls `disconnect()` which sets `intentionalCloseRef = true` and closes socket
- No stale subscriptions: callback refs (`onMessageRef`, `onConnectRef`, `onDisconnectRef`) updated via `useEffect` without triggering reconnect
- Heartbeat interval (`30s`) on server terminates dead connections
- Stream viewer cleanup on disconnect removes userId from all `streamViewers` sets

---

## Event Types

### 1. Authentication

| Field | Value |
|---|---|
| **Event** | `auth` |
| **Direction** | Client → Server |
| **Payload** | `{ type: 'auth', userId: number }` |
| **Response** | `{ type: 'auth_success', userId: number }` |
| **Side effects** | Upserts `user_presence` (isOnline: true), broadcasts `presence_update` to followers |

### 2. Direct Messages

| Field | Value |
|---|---|
| **Event** | `message` |
| **Direction** | Client → Server → Conversation participants |
| **Payload (send)** | `{ type: 'message', conversationId: number, content: string }` |
| **Payload (receive)** | `{ type: 'new_message', message: Message, conversationId: number }` |
| **Side effects** | Inserts into `messages` table via `storage.sendMessage()`, broadcasts `unread_count` to other participants |

### 3. Typing Indicators

| Field | Value |
|---|---|
| **Event** | `typing` / `stop_typing` |
| **Direction** | Client → Server → Conversation participants (excluding sender) |
| **Payload (send)** | `{ type: 'typing', conversationId: number, isTyping: boolean }` |
| **Payload (receive)** | `{ type: 'typing', userId: number, conversationId: number, isTyping: boolean }` |
| **Side effects** | Updates `user_presence.typingInConversation` |

### 4. Unread Count Updates

| Field | Value |
|---|---|
| **Event** | `unread_count` |
| **Direction** | Server → Client |
| **Payload** | `{ type: 'unread_count', count: number }` |
| **Trigger** | Sent to conversation participants when a new message is received |
| **Implementation** | `storage.getUnreadMessageCount()` counts unread messages across all conversations |

### 5. Read Receipts

| Field | Value |
|---|---|
| **Event** | `read` |
| **Direction** | Client → Server → Conversation participants (excluding sender) |
| **Payload (send)** | `{ type: 'read', conversationId: number }` |
| **Payload (receive)** | `{ type: 'read_receipt', conversationId: number, userId: number }` |
| **Side effects** | `storage.markMessagesAsRead()` updates `messages.isRead` and `conversationParticipants.lastReadAt` |

### 6. Message Reactions

| Field | Value |
|---|---|
| **Event** | `reaction` |
| **Direction** | Client → Server → Conversation participants |
| **Payload (send)** | `{ type: 'reaction', messageId: number, emoji: string }` |
| **Payload (receive)** | `{ type: 'reaction', messageId: number, userId: number, emoji: string }` |
| **Side effects** | Inserts into `message_reactions` table |

### 7. Online/Offline Presence

| Field | Value |
|---|---|
| **Event** | `presence_update` |
| **Direction** | Server → Followers |
| **Payload** | `{ type: 'presence_update', userId: number, isOnline: boolean, lastSeen?: string }` |
| **Trigger** | On WebSocket auth (online) and WebSocket close (offline) |
| **Implementation** | Queries `storage.getFollowers()` and sends to each connected follower |

### 8. Real-Time In-App Notifications

| Field | Value |
|---|---|
| **Event** | `notification` |
| **Direction** | Server → Target user |
| **Payload** | `{ type: 'notification', id: number, notifType: string, actorId?: number, postId?: number, content?: string, fromUsername?: string, fromAvatar?: string, createdAt: string }` |
| **Trigger** | `pushNotification()` helper — inserts notification into DB and pushes via WebSocket simultaneously |
| **Sources** | Post likes, follows, comments, shot gifts |

### 9. Live Stream Join

| Field | Value |
|---|---|
| **Event** | `live_join` |
| **Direction** | Client → Server → All stream viewers |
| **Payload (send)** | `{ type: 'live_join', streamId: number, userId: number, username: string, avatar?: string }` |
| **Payload (receive)** | `{ type: 'live_join', userId: number, username: string, avatar?: string, viewerCount: number, streamId: number }` |
| **Side effects** | Adds to `streamViewers` Map, inserts `live_stream_viewers` row, updates `live_streams.viewerCount` and `peakViewers` via `GREATEST()` |

### 10. Live Stream Leave

| Field | Value |
|---|---|
| **Event** | `live_leave` |
| **Direction** | Client → Server → All stream viewers (also triggered on disconnect) |
| **Payload (send)** | `{ type: 'live_leave', streamId: number, userId: number }` |
| **Payload (receive)** | `{ type: 'live_leave', userId: number, viewerCount: number, streamId: number }` |
| **Side effects** | Removes from `streamViewers` Map, updates `live_stream_viewers.leftAt` and `watchTime`, updates `live_streams.viewerCount` |
| **Disconnect cleanup** | `ws.on('close')` iterates all `streamViewers` entries to clean up disconnected user |

### 11. Live Stream Viewer Count

| Field | Value |
|---|---|
| **Event** | `live_viewer_count` |
| **Direction** | Server → Stream viewers |
| **Payload** | `{ type: 'live_viewer_count', viewerCount: number }` |
| **Trigger** | Included in `live_join` and `live_leave` broadcasts |

### 12. Live Stream Chat

| Field | Value |
|---|---|
| **Event** | `live_chat` |
| **Direction** | Client → Server → All stream viewers |
| **Payload (send)** | `{ type: 'live_chat', streamId: number, userId: number, username: string, avatar?: string, message: string, giftAmount?: number }` |
| **Payload (receive)** | `{ type: 'live_chat', id: number, streamId: number, userId: number, username: string, avatar?: string, message: string, giftAmount?: number, createdAt: string }` |
| **Side effects** | Inserts into `live_stream_chat` table. Messages capped at 200 in client-side buffer. |

### 13. Live Stream Reactions

| Field | Value |
|---|---|
| **Event** | `live_reaction` |
| **Direction** | Client → Server → All stream viewers (excluding sender) |
| **Payload (send)** | `{ type: 'live_reaction', streamId: number, userId: number, emoji: string }` |
| **Payload (receive)** | `{ type: 'live_reaction', userId: number, emoji: string, streamId: number }` |
| **Client behavior** | Sender sees own reaction immediately (optimistic). Remote reactions capped at 30 in buffer, auto-cleaned every 500ms (3s TTL). |

### 14. Broadcast Update (Admin/System)

| Field | Value |
|---|---|
| **Event** | (variable type) |
| **Direction** | Server → All connected clients |
| **Payload** | `{ type: string, data: any, timestamp: number }` |
| **Usage** | `broadcastUpdate()` available globally for admin/system announcements |

---

## Server-Side Data Structures

| Structure | Type | Purpose |
|---|---|---|
| `wsClients` | `Map<number, WebSocket>` | Maps userId to their active WebSocket connection |
| `streamViewers` | `Map<number, Set<number>>` | Maps streamId to set of viewer userIds |

---

## Helper Functions

| Function | Signature | Purpose |
|---|---|---|
| `sendToUser` | `(userId, data) → void` | Send message to specific connected user |
| `broadcastToStream` | `(streamId, data, excludeUserId?) → void` | Send to all viewers in a stream |
| `broadcastToConversation` | `(conversationId, data, excludeUserId?) → void` | Send to all participants in a DM conversation |
| `broadcastUpdate` | `(type, data) → void` | Send to all connected clients |
| `pushNotification` | `(targetUserId, notifData) → Promise<Notification>` | Insert notification into DB + push via WebSocket |

---

## Bugs Fixed in This Audit

### Frontend
1. **Stale closure in `useWebSocket`**: `onMessage`/`onConnect`/`onDisconnect` callbacks were in `connect` dependency array, causing infinite reconnect loops on every render. Fixed with refs.
2. **Notifications page duplicate WebSocket**: Created its own raw WebSocket instead of using `useWebSocket` hook, causing duplicate connections, no auth message, and reconnect leaks on unmount. Replaced with `useWebSocket` hook.
3. **`useLiveStream` stale closure**: Same pattern as `useWebSocket`. Fixed with refs and `intentionalCloseRef`.
4. **`useLiveStream` disconnect crash**: Tried to `send()` on already-closed socket. Added `readyState === WebSocket.OPEN` check before sending `live_leave`.
5. **Missing `enabled` prop**: Both hooks now accept `enabled` flag to prevent connecting when not needed.
6. **No exponential backoff**: Both hooks previously used fixed 3s delay. Now use exponential backoff (1s base, 2x multiplier, capped at 30s/15s).

### Backend
7. **No notification push via WebSocket**: Notifications were inserted into DB but never pushed to connected clients. Added `pushNotification()` helper that inserts + pushes.
8. **No presence broadcast**: Users going online/offline didn't notify anyone. Added `presence_update` broadcasts to followers on auth and close.
9. **No unread count broadcast**: New DMs didn't update unread counts in real-time. Added `unread_count` event sent to conversation participants.
10. **user_presence FK crash**: Auth handler crashed when userId didn't exist in users table. Wrapped in try-catch.
11. **Community like notification not pushed**: Post like notification was DB-only. Now uses `pushNotification()` for real-time delivery.
12. **Follow notification missing**: Following a user didn't create any notification. Added `pushNotification()` call to follow endpoint.

---

## Peak Viewer Tracking

Peak viewers are tracked in the `live_streams.peakViewers` column using PostgreSQL's `GREATEST()` function:
```sql
UPDATE live_streams SET
  viewer_count = <current>,
  peak_viewers = GREATEST(peak_viewers, <current>)
WHERE id = <streamId>
```
This atomically ensures `peakViewers` only increases, never decreases.

---

## Disconnect Cleanup

When a WebSocket connection closes:
1. Remove userId from `wsClients` Map
2. Iterate all `streamViewers` entries → remove userId from any stream sets
3. For each stream the user was in: update `live_stream_viewers.leftAt`, update `live_streams.viewerCount`, broadcast `live_leave` to remaining viewers
4. Clean up empty stream sets (`streamViewers.delete(sid)`)
5. Update `user_presence` → isOnline: false, lastSeen: now, typingInConversation: null
6. Broadcast `presence_update` (offline) to all followers

---

## Client-Side Fallback States

Both hooks expose connection state:
- `useWebSocket`: `isConnected` boolean + `connectionState` enum (`connecting` | `connected` | `disconnected`)
- `useLiveStream`: `isConnected` boolean
- Notifications page shows Wi-Fi/WifiOff icon based on `wsConnected` state
- Messages page shows connection status indicator
- All `send` functions check `readyState === WebSocket.OPEN` before sending (returns false if not connected)
