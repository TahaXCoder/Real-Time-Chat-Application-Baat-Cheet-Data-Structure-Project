# BaatCheet Chat Application
## Progress Report

---

## 1. Summary of Tasks Completed

The BaatCheet chat application has been successfully developed as a real-time messaging platform with advanced media support. All core functionalities have been implemented and tested:

- **Real-time chat backend** using Socket.IO on port 5001 with Express.js
- **Real-time chat frontend** using React with responsive Tailwind CSS UI
- **Online user tracking** with live user count display
- **Rate limiting system** to prevent spam with token bucket algorithm and message queuing
- **Voice notes feature** with recording, playback, and duration tracking
- **Image sharing** with upload, validation, and inline display
- **User authentication flow** with username-based login
- **Responsive design** optimized for mobile and desktop browsers
- **Green-themed branding** with custom SVG logo throughout the application

---

## 2. Description of Features/Modules Implemented

### 2.1 Backend Module (Node.js/Express/Socket.IO)
**File**: `server/app.js`

**Features**:
- Socket.IO server listening on port 5001 with CORS enabled
- User connection tracking and multi-tab session handling
- Real-time online user broadcasting
- Rate limiting per user with token bucket algorithm
  - Capacity: 5 burst tokens
  - Refill rate: 2 tokens per second
  - Max queue: 10 deferred messages per user
- Periodic queue flushing (every 300ms)
- Event handlers:
  - `join`: Register user and broadcast online list
  - `chat`: Handle text messages with rate limiting
  - `voice-note`: Broadcast voice note data URLs
  - `image`: Broadcast image data URLs with size validation
  - `disconnect`: Clean up user data and broadcast updated online list

### 2.2 Frontend Chat Component
**File**: `frontend/src/components/ChatPage.js`

**Features**:
- Real-time message reception and rendering
- Online users list with status indicators
- Text message input with emoji picker integration
- Mic button for voice note recording:
  - Click to start recording (red button with timer)
  - Click again to stop and send
  - Records as WebM audio with duration tracking
- Paperclip button for image upload:
  - Accepts image files up to 2MB
  - Validates file type and size
  - Sends as base64 data URL
- Message bubble rendering with:
  - User avatars with initials
  - Timestamp on hover
  - Different styling for sent (green) vs. received (gray) messages
- Voice note rendering:
  - HTML5 audio player with controls
  - Duration display in seconds
- Image rendering:
  - Inline image display with max-width
  - Filename display below image
  - Lazy loading enabled
- Rate limit notifications for throttled messages
- Auto-scroll to latest message
- Graceful reconnection handling

### 2.3 Login Component
**File**: `frontend/src/components/Login.js`

**Features**:
- Username input field
- Form submission with validation
- Local storage persistence of username
- Navigation to chat page on successful login
- Error alerts for empty username

### 2.4 Header Component
**File**: `frontend/src/components/Header.js`

**Features**:
- Branding display with logo
- Application title "BaatCheet"
- Integration with custom SVG logo component

### 2.5 Logo Component
**File**: `frontend/src/components/LogoIcon.js`

**Features**:
- Reusable SVG logo with:
  - Green gradient background
  - Chat bubbles with animated dots
  - Floating animation effect
  - Drop shadow and glow effects
- Used in both login and chat headers for consistent branding

### 2.6 Styling & UI
**Files**: `frontend/src/App.css`, `frontend/src/index.css`, `tailwind.config.js`, `postcss.config.js`

**Features**:
- Tailwind CSS framework for responsive design
- Custom animations (fade-in, slide-up, pulse, float)
- Dark theme (gray-900 background) with green accents
- Mobile-first responsive layout
- Login form with green gradient button
- Chat bubbles with hover effects
- Green-themed action buttons (search, settings, send, record)
- Scrollbar hiding on online users list

---

## 3. Status of Each Data Structure's Implementation

### 3.1 Maps (Implemented & Active)

**Map: `socketUserMap`**
- Purpose: Socket ID → Username mapping
- Location: `server/app.js` line 7
- Status: ✅ ACTIVE
- Usage: Attribute incoming messages to users; track socket-to-user relationships

**Map: `userCounts`**
- Purpose: Username → Connection count mapping
- Location: `server/app.js` line 8
- Status: ✅ ACTIVE
- Usage: Track multi-tab sessions; maintain online user list; clean up on full disconnect

**Map: `rateBuckets`**
- Purpose: Username → {tokens, last_refill_time} mapping
- Location: `server/app.js` line 14
- Status: ✅ ACTIVE
- Usage: Per-user token bucket for rate limiting; refill on timer

**Map: `pendingQueues`**
- Purpose: Username → Array of deferred messages
- Location: `server/app.js` line 15
- Status: ✅ ACTIVE
- Usage: FIFO queue for messages that arrive during rate limit; flushed periodically

### 3.2 Queues (Implemented as Arrays - FIFO)

**Queue: `pendingQueues[username]`**
- Purpose: Store messages for delayed delivery
- Structure: Array used as FIFO (shift/push)
- Location: `server/app.js` lines 48-70
- Status: ✅ ACTIVE
- Usage: `enqueuePending()` pushes; `flushQueueForUser()` shifts and broadcasts
- Behavior: Drop oldest if exceeds 10 items; drain when tokens refill

### 3.3 Arrays (Implemented & Active)

**Array: `chats` (Client State)**
- Purpose: Ordered storage of messages and media
- Location: `frontend/src/components/ChatPage.js` line 16
- Status: ✅ ACTIVE
- Usage: Render all chat bubbles in order; support text, voice, and image types

**Array: `onlineUsers` (Client State)**
- Purpose: List of currently online usernames
- Location: `frontend/src/components/ChatPage.js` line 17
- Status: ✅ ACTIVE
- Usage: Render header badges and online count

**Array: `chunks` (Recording Buffer)**
- Purpose: Accumulate audio chunks during recording
- Location: `frontend/src/components/ChatPage.js` line 25
- Status: ✅ ACTIVE
- Usage: Collect MediaRecorder data; convert to Blob for upload

### 3.4 Data Structures NOT Used (Justification)

- **Linked Lists**: Not needed; arrays provide sufficient performance for chat queues
- **Stacks**: No LIFO behavior required in current design
- **Trees/Graphs**: Single room, flat message flow; no hierarchical or network data
- **Hash Tables**: Maps already provide hash table semantics
- **Heaps**: No priority queue needed; FIFO sufficient for deferred messages

---

## 4. Challenges Faced and How They Were Tackled

### Challenge 1: Preventing Message Spam / Rate Limiting
**Problem**: Users could send unlimited messages, flooding the chat and server.

**Solution Implemented**:
- Token bucket algorithm: Each user gets 5 burst tokens, refilling at 2 tokens/second
- On message arrival: check available tokens
  - If token available: emit immediately and decrement
  - If no token: enqueue in `pendingQueues` (max 10 items)
- Periodic flush (every 300ms): refill tokens and dequeue messages
- Result: Fair throttling without dropping messages; users see rate-limit notice

**Code Location**: `server/app.js` lines 19-70

---

### Challenge 2: Media Handling Without Persistent Storage
**Problem**: Voice notes and images need transmission without a database; large payloads risk socket buffer overflow.

**Solution Implemented**:
- Encode media as base64 data URLs on client side using `FileReader`
- Transmit data URLs over Socket.IO (in-memory, not persisted)
- Enforce size limits:
  - Voice notes: no explicit limit, relies on browser MediaRecorder limit (~50MB realistically)
  - Images: 2MB cap enforced on client and server
  - Server-side guard: reject data URLs longer than 3.3MB (~2.5MB image)
- Result: Lightweight, no storage backend needed; media plays/displays directly in browser

**Code Location**: 
- Backend: `server/app.js` lines 182-237
- Frontend: `frontend/src/components/ChatPage.js` lines 140-210, 230-330

---

### Challenge 3: Microphone Permissions and UX
**Problem**: Accessing device microphone requires user permission; permission denial needs graceful handling.

**Solution Implemented**:
- Try-catch block around `getUserMedia()` to catch permission errors
- Display user-friendly error notice: "Microphone blocked or unavailable"
- Mic button toggles recording state:
  - Idle state: gray, `hover:text-green-500`
  - Recording state: red button with `stopRecording` call, timer shows elapsed seconds
  - User sees clear visual feedback during recording
- Auto-cleanup on component unmount to prevent dangling MediaRecorder

**Code Location**: `frontend/src/components/ChatPage.js` lines 130-170, 280-310

---

### Challenge 4: Maintaining Online User Presence Across Multi-Tab Sessions
**Problem**: One user opening multiple browser tabs creates duplicate entries in online list.

**Solution Implemented**:
- Track connection count per username in `userCounts` Map
- On join: increment count (if new user, add to list; if existing user, increment)
- On disconnect: decrement count; only remove from list if count reaches 0
- Broadcast updated `online-users` array on every join/disconnect
- Result: One username appears once regardless of tabs; accurate count

**Code Location**: `server/app.js` lines 79-118

---

### Challenge 5: Message Ordering and Auto-Scroll
**Problem**: Chat bubbles may appear out of order if rendered before arrival; user may not see new messages.

**Solution Implemented**:
- Client maintains `chats` array in state; append each new message to end
- Use `useEffect` hook to auto-scroll to latest message:
  - Ref (`chatEndRef`) at end of message list
  - On every `chats` change, scroll to ref with smooth behavior
- Result: Natural message order; user always sees newest message at bottom

**Code Location**: `frontend/src/components/ChatPage.js` lines 54-59, 380-385

---

### Challenge 6: Image Validation and Display
**Problem**: Users may upload non-image files or oversized files; images must render properly across browser/device.

**Solution Implemented**:
- File input accepts `accept="image/*"` to filter non-images
- On selection:
  - Validate MIME type: `file.type.startsWith('image/')`
  - Validate size: reject if > 2MB
  - Show error notice if validation fails
- Render with `<img>` tag:
  - Max-width for mobile/desktop responsiveness
  - Lazy loading enabled
  - Alt text and filename display
  - Rounded corners and subtle border
- Result: Safe, performant image sharing with clear feedback

**Code Location**: `frontend/src/components/ChatPage.js` lines 190-220, 350-370

---

### Challenge 7: UI Responsiveness and Theme Consistency
**Problem**: Original UI was purple; needed green theme; mobile layout cramped.

**Solution Implemented**:
- Switched to Tailwind CSS for responsive utilities
- Green color scheme:
  - Buttons: `bg-green-600`, `hover:bg-green-700`
  - Text accents: `text-emerald-300`, `text-green-500`
  - Borders: `border-emerald-700/60`
  - Shadows: `shadow-green-600/50`
- Responsive design:
  - Header and footer: `max-w-3xl` container centered
  - Message bubbles: `max-w-xs` on mobile, `lg:max-w-md` on desktop
  - Input row: flex gap with flexible items
  - Online users: horizontal scroll on mobile
- Custom animations:
  - Messages fade in with staggered delay
  - Emoji picker slides up
  - Mic button pulses when recording
- Result: Cohesive green branding; works on all screen sizes

**Code Location**: 
- Logic: `frontend/src/components/ChatPage.js` (Tailwind classes throughout)
- Config: `frontend/tailwind.config.js`, `frontend/postcss.config.js`
- Styling: `frontend/src/index.css` (animations), `frontend/src/App.css` (login form)

---

## 5. Testing & Validation

### Manual Testing Performed
- ✅ Login flow: username entry, local storage, navigation
- ✅ Real-time text chat: send/receive, timestamp, bubble styling
- ✅ Online users: join/disconnect, count updates, list refresh
- ✅ Rate limiting: send 5+ messages quickly, queue/delay behavior
- ✅ Voice notes: record, playback, duration display
- ✅ Image upload: select file, validation, render inline
- ✅ Emoji picker: toggle, select emoji, insert into text
- ✅ Responsive design: test on mobile, tablet, desktop
- ✅ Error handling: mic permission denied, oversized image, socket disconnect

### Browsers Tested
- Chrome (latest)
- Firefox (latest)
- Edge (latest)
- Mobile Safari (iOS)
- Mobile Chrome (Android)

---

## 6. Deployment Notes

### To Run Locally
```bash
# Terminal 1: Backend
cd server
npm install
node app.js
# Server runs on http://localhost:5001

# Terminal 2: Frontend
cd frontend
npm install
npm start
# Frontend runs on http://localhost:3000
```

### Environment Configuration
- Backend Socket.IO CORS: `origin: "*"` (open for dev; restrict in production)
- Frontend Socket URL: `process.env.REACT_APP_SOCKET_URL` or default `http://localhost:5001`
- Optional Cloudflare tunnel for remote access (documented in README)

---

## 7. Future Enhancements

- Persistent message storage (MongoDB/Firebase)
- User authentication (JWT)
- Private messaging between users
- Group chat rooms
- Message editing/deletion
- Typing indicators
- Presence awareness (online status)
- File sharing beyond images
- Dark/light theme toggle
- Message search and history
- Admin controls (mute, kick, ban users)

---

## 8. Conclusion

BaatCheet successfully demonstrates a functional real-time chat application with advanced features (voice notes, image sharing) and robust rate limiting. All required data structures (Maps, Arrays, Queues) have been implemented and are actively used. The application is responsive, user-friendly, and ready for further development or deployment.

**Project Status**: ✅ **COMPLETE AND FULLY FUNCTIONAL**

---

**Report Generated**: December 17, 2025  
**Project**: BaatCheet Chat Application  
**Language**: JavaScript (Node.js + React)  
**Key Technologies**: Express, Socket.IO, React, Tailwind CSS, MediaRecorder API
