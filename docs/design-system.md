# memour design system

Status: **draft**. This is a written spec. It does not depend on any frontend stack, so it can be turned into code once the stack is chosen.

Sections marked **Open** are decisions that have not been made yet.

---

## 1. Direction

**Open.** The visual direction is not decided yet. Candidates:

- **Warm & tactile:** the physical corkboard. Paper, pins, tape, soft shadows.
- **Playful scrapbook:** bolder color, stickers, handwritten accents, slightly tilted items.

A mix of the two is likely. Once a direction is picked, it should be written here as a few lines that every later decision can be checked against.

## 2. Principles

These hold whatever direction is chosen:

1. **The memories come first.** The interface frames the user's media. It never competes with it.
2. **Polished.** Spacing, type and motion follow the tokens below. No one-off values.
3. **Both themes are first-class.** Every color is a token with a light and a dark value. Nothing is designed for one theme and patched for the other.
4. **Accessible.** Text meets WCAG AA contrast in both themes. Everything works with a keyboard. Motion respects `prefers-reduced-motion`.

## 3. Tokens

Tokens are named by **role**, not by appearance (`color.surface.board`, not `color.brown`). That way the direction can change without renaming anything.

Naming: `category.group.variant`, for example `color.text.muted` or `space.4`.

### 3.1 Color

Each token has a light and a dark value. **Open:** all values.

| Token | Role |
|---|---|
| `color.bg.app` | Page background behind everything |
| `color.surface.board` | The corkboard / canvas itself |
| `color.surface.card` | Items placed on the board |
| `color.surface.raised` | Menus, popovers, dialogs |
| `color.text.primary` | Main text |
| `color.text.muted` | Secondary text, metadata |
| `color.text.on-accent` | Text placed on accent color |
| `color.accent.primary` | Main interactive color |
| `color.accent.secondary` | Supporting accent |
| `color.border.subtle` | Dividers, card edges |
| `color.border.focus` | Keyboard focus ring |
| `color.state.success` / `warning` / `danger` | Feedback |

### 3.2 Typography

**Open:** typefaces and the scale's values.

| Token | Role |
|---|---|
| `font.family.ui` | Interface text |
| `font.family.display` | Headings, board titles |
| `font.family.note` | Captions and notes written by users. Could be handwritten in style, depending on direction |
| `font.size.xs` to `font.size.2xl` | Size scale |
| `font.weight.regular` / `medium` / `bold` | Weights |
| `font.leading.tight` / `normal` / `relaxed` | Line heights |

### 3.3 Spacing

A single scale based on one unit. **Open:** the base unit (4px is common).

`space.0`, `space.1`, `space.2`, `space.3`, `space.4`, `space.6`, `space.8`, `space.12`, `space.16`

### 3.4 Shape and depth

| Token | Role |
|---|---|
| `radius.sm` / `md` / `lg` / `full` | Corner radii |
| `shadow.flat` | Resting on the board |
| `shadow.lifted` | Hovered or being dragged |
| `shadow.overlay` | Dialogs and popovers |

Shadows matter more here than in most apps, because items sit on a board. Dark-theme shadows need their own values.

### 3.5 Motion

| Token | Role |
|---|---|
| `motion.duration.fast` / `base` / `slow` | Durations |
| `motion.easing.standard` / `enter` / `exit` | Easing curves |

All motion has a reduced-motion fallback.

## 4. Components

An inventory based on what memour does: uploading media and adding captions and text on a board. **Open:** detailed specs, written one by one as each component is designed.

**Board**
- Board canvas
- Media item (photo, video, GIF)
- Caption
- Text note
- Item toolbar (actions on a selected item)

**Input and actions**
- Button (primary, secondary, ghost, danger)
- Icon button
- Text input / text area
- Upload drop zone
- Upload progress

**Feedback and overlays**
- Dialog
- Popover / menu
- Toast
- Empty state
- Loading state

Each component spec should cover: purpose, anatomy, variants, states (default, hover, focus, active, disabled, loading), the tokens it uses, and its accessibility notes.

## 5. Theming

- Light and dark are both defined from the start.
- The default follows the system setting (`prefers-color-scheme`). **Open:** whether users can override it.
- User media is never recolored by the theme. Only the interface around it changes.

## 6. Open decisions

- [ ] Visual direction (section 1)
- [ ] Color values for light and dark
- [ ] Typefaces
- [ ] Base spacing unit
- [ ] Icon set
- [ ] Manual theme switch
- [ ] Token file format, once the stack is chosen
