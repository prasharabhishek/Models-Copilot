# Design Guidelines: Gridlines Agent Chat Application

## Design Approach
**Reference-Based Approach**: Drawing from modern chat interfaces like ChatGPT, Linear, and Slack, with a distinct dark theme aesthetic matching the provided screenshots.

## Core Design Principles
1. **Dark-First Interface**: Deep charcoal backgrounds with teal/cyan accents for interactive elements
2. **Conversation-Centric**: Chat messages are the focal point with minimal chrome
3. **Efficient Navigation**: Persistent sidebar for conversation history and quick access

---

## Typography System

**Primary Font**: Inter or system-ui for clean, readable interface text

**Hierarchy**:
- Page titles: text-xl font-semibold (Gridlines Agent - experimental)
- Chat messages: text-base font-normal
- Sidebar items: text-sm font-medium
- Timestamps/metadata: text-xs text-gray-400
- Button text: text-sm font-medium

---

## Layout System

**Spacing Units**: Use Tailwind units of **2, 3, 4, 6, 8** for consistent rhythm
- Component padding: p-4, p-6
- Section margins: mb-4, mb-6, mb-8
- Icon spacing: gap-2, gap-3

**Grid Structure**:
- Two-column layout: Sidebar (280px fixed) + Main content area (flex-1)
- Mobile: Stack to single column with collapsible sidebar

---

## Component Library

### 1. Authentication Screen
- Centered card layout (max-w-md)
- "Welcome back" heading with brand name
- Email and password inputs with labels
- Primary action button (full width)
- "Powered by Models Copilot" footer text

### 2. Sidebar (Left Navigation)
**Structure**:
- New chat button at top (teal/cyan background)
- Search input field with icon
- Conversation history grouped by time periods:
  - "Previous 7 days"
  - "Previous 30 days"
- Each conversation item shows truncated preview text
- User profile section at bottom

**Styling**:
- Background: bg-gray-900 or bg-gray-950
- Active conversation: subtle teal/cyan highlight or left border accent
- Hover states: slight background lightening
- Padding: p-4 for container, p-3 for list items

### 3. Main Chat Area
**Layout**:
- Header: App title with subtle border-bottom
- Messages container: flex-1 with overflow-y-auto, centered max-w-3xl
- Input area: fixed at bottom

**Message Bubbles**:
- User messages: Right-aligned, teal/cyan background
- AI responses: Left-aligned, dark gray background
- Padding: px-4 py-3
- Rounded corners: rounded-lg
- Spacing between messages: mb-4

**Input Component**:
- Multi-line textarea with border
- Icon buttons: Attachment, Voice input
- Send button: teal/cyan background, rounded
- Container padding: p-4
- Background: slightly lighter than main area

### 4. User Profile Dropdown
**Trigger**: Email address with chevron icon
**Menu Items**:
- My Spreadsheets
- My Files
- Help & FAQ
- Settings (with icon)
- Log out (with icon, red text for emphasis)

**Styling**:
- Dropdown: bg-gray-800, rounded-lg, shadow-lg
- Menu items: px-4 py-2, hover:bg-gray-700
- Icons: 16px, aligned left with gap-3

### 5. Buttons & Inputs

**Primary Button** (New chat, Send):
- Background: teal-500 or cyan-500
- Text: white, font-medium
- Padding: px-4 py-2
- Rounded: rounded-lg
- Hover: brightness increase

**Input Fields**:
- Dark background: bg-gray-800
- Light border: border-gray-700
- Focus state: teal/cyan ring
- Padding: px-3 py-2
- Rounded: rounded-lg

**Search Input**:
- Icon prefix (search icon)
- Placeholder text: text-gray-500
- Background: bg-gray-800

---

## Color Specifications
**Background Palette**:
- Primary background: Very dark gray (#0F1419 or similar)
- Secondary background: Dark gray (#1A1F2E)
- Sidebar: Slightly darker variant

**Accent Colors**:
- Primary accent: Teal/Cyan (#14B8A6 or #06B6D4)
- Interactive elements: Same teal/cyan
- Text primary: White/off-white
- Text secondary: Gray-400
- Text muted: Gray-500
- Danger (logout): Red-500

**Message Bubbles**:
- User: Teal/cyan with opacity
- AI: Dark gray (#1F2937)

---

## Interaction Patterns

**Conversation Selection**:
- Click conversation item to load in main area
- Active state: left border accent + background highlight

**Message Input**:
- Auto-resize textarea as user types
- Enter to send, Shift+Enter for new line
- Clear input after sending

**Sidebar Toggle** (Mobile):
- Hamburger menu icon in header
- Slide-in animation from left

**Profile Dropdown**:
- Click email to toggle
- Close on outside click
- Smooth fade-in animation

---

## Responsive Behavior

**Desktop (1024px+)**: Full two-column layout
**Tablet (768px-1023px)**: Collapsible sidebar, overlay when open
**Mobile (<768px)**: 
- Hidden sidebar by default
- Full-width chat area
- Toggle button for sidebar
- Stack all elements vertically

---

## Branding Elements
- "Gridlines Agent - experimental" title in header
- "Powered by Models Copilot" in footer/login (text-xs, text-gray-500)
- Consistent teal/cyan accent throughout for brand recognition

---

## Accessibility Considerations
- Focus indicators on all interactive elements (teal/cyan ring)
- Sufficient contrast ratios for text on dark backgrounds
- Keyboard navigation support for sidebar and messages
- ARIA labels for icon-only buttons
- Screen reader friendly conversation history structure