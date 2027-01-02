# Design

First draft, Dec 23, 2026. The login, counter choice and menu are built and were checked in a desktop browser at tablet and phone sizes, not on a real tablet. Change this file when we see what works.

**Mockup:** finished Dec 23, 2026, and private to Dev. It covers login, counter, counter while offline, kitchen, and the manager's Today, Stock and Menu pages. The data is made up.

## Principles

1. **Speed first.** The cashier's next tap should always be the biggest, closest button.
2. **Readable from far away.** Kitchen staff look up from about 2 metres.
3. **Never colour alone.** Every status shows its name as well as its colour.
4. **Say what went wrong and what to do next.** "Not enough fillets for 2 burgers. Remove 1." is better than "Error".

## Look

- **An order is a paper ticket.** It is a receipt with a torn edge at the counter, a ticket in the kitchen, and a bag on the pickup shelf when it is ready. One idea ties the three screens together.
- **Plain headers.** One thin turmeric line runs under every header, with nothing else around it. The first version had truck-art scallops. Dev replaced them on Dec 25 for a more professional, minimal look.
- **The burger that builds itself.** On the login page its layers float apart. A valid email drops the patty and cheese into place, and a password drops the rest. It is the one playful thing in the app, and only the login and counter choice pages have it. People who ask their device for less motion see it change without movement.
- **Drawn food.** Each menu item has a simple drawing on a sunburst, so cashiers can find items by picture as well as name.

## Colours

All text and background pairs below meet the 4.5:1 contrast standard.

| Name | Value | Use |
|---|---|---|
| Ink | `#16261F` | Main text |
| Muted | `#55645C` | Secondary text |
| Paper | `#F7F8F5` | Counter and manager background |
| White | `#FFFFFF` | Cards on paper |
| Border | `#7F8D86` | Input and button outlines |
| Turmeric | `#F2B705` | The one main action on a screen, with ink text |
| Leaf green | `#0F5C43` | Header and selected items, with white text |
| Kitchen background | `#101A16` | Kitchen screen |
| Kitchen card | `#1C2A24` | Order cards in the kitchen |
| Kitchen text | `#F1F4F0` | Text on the kitchen screen |

The kitchen screen is dark because it stays on all night. The counter and manager screens are light.

Decoration only: pale yellow, peach and green sunbursts behind the food.

### Status colours

White text on a coloured label.

| Status | Value |
|---|---|
| New | `#1D5FBF` |
| Preparing | `#A84B0B` |
| Ready | `#1B7A3D` |
| Collected, Cancelled | `#5F6B66` |
| Late, error, out of stock | `#B3261E` |

## Text

- **Font:** Noto Sans, with Noto Naskh Arabic for Urdu notes. Both are stored in the app, so they work offline.
- **Numbers:** fixed-width digits for prices, quantities and timers, so they don't jump around.
- **Notes:** the text direction follows the language, so Urdu reads right to left.

| Use | Size |
|---|---|
| Kitchen order number | 32 px |
| Kitchen items | 22 px |
| Kitchen notes | 22 px, bold, turmeric |
| Counter buttons and items | 18 px |
| Normal text | 16 px |
| Smallest text | 14 px |

## Spacing and touch

- Spacing steps: 4, 8, 12, 16, 24 and 32 px.
- Counter and kitchen buttons are at least 56 px high. Everything else that can be tapped is at least 44 px.
- At least 8 px between buttons, so a rushed tap doesn't hit the wrong one.

## Screens

### Landing page

- Order A-014 ties the page together. Its receipt is at the top, and its ticket is waiting in the pretend kitchen below.
- The pretend branch shows counter, kitchen and stock side by side, in the colours of the real screens. Below 1100 px the counter is above the other two, and on a phone all three are stacked.
- The receipt prints out of the turmeric line under the header. That is the only movement. It is off on phones and for people who ask for less motion.
- The pretend branch reads the sample menu, stock and recipes. Only the prices on the receipt are typed in, so change those by hand.

### Preview picture

- `src/app/opengraph-image.png`, 1200 x 630 px. It shows when a link to the site is shared. It is a finished picture, so draw a new one if the headline or the colours change.

### Counter (landscape tablet)

```text
┌───────────────────────────────────────────────────┐
│ TezKitchen · Lahore · Counter A      Online  Sana │
├────────────────────────────────┬──────────────────┤
│ Burgers  Chicken  Sides  Deals │ Order            │
│                                │ 1 Crispy Burger  │
│ ┌────────┐ ┌────────┐ ┌──────┐ │ 1 Crispy Burger  │
│ │ Crispy │ │ Double │ │ ...  │ │   No mayo        │
│ │ Rs 550 │ │ Rs 750 │ │      │ │ 1 Fries          │
│ └────────┘ └────────┘ └──────┘ │                  │
│                                │ Total   Rs 1,350 │
│                                │ [Cash|Card]      │
│                                │ Cash [    1500 ] │
│                                │   Change Rs 150  │
│                                │ [ Place order  ] │
└────────────────────────────────┴──────────────────┘
```

- The header switches between "New order" and "Open orders". Open orders is where the cashier cancels a New order or marks a Ready one collected. While offline it lists the orders waiting to sync.
- The change appears while the cashier types the cash, and again after the order is placed, next to "Print receipt".
- The printed receipt is black on white, 72 mm wide, with the order number as the largest text.
- Open orders are in three columns: Ready, Preparing and New.
- An "All" category comes first, because the 10 items fit on one screen. Deals are twice as wide, so the grid has no gaps.
- Choosing a category makes its items large and keeps the rest of the menu below in small buttons, so adding fries to a burger never needs a second category tap.
- The total and "Place order" stay on screen. Only the list of items scrolls.
- Items marked unavailable stay in place, greyed out and labelled "Unavailable", so the layout doesn't shift.
- When offline, a banner across the top says "Offline. 3 orders waiting to sync." and links to those orders.

### Kitchen (landscape tablet or TV)

- Cards in a grid, oldest first from the top left.
- Each card shows the order number, waiting time, items, notes and one full-width button: "Start preparing" or "Mark ready".
- The strip at the top of the card shows the status by name and colour. It turns red when the order is late.
- A bar under the strip fills up over the 10 minutes, so staff can compare orders at a glance.
- Orders marked ready move to a pickup shelf along the bottom.
- The waiting time turns into a "Late" label after 10 minutes. This is a starting value.
- If the connection drops, a banner says "Reconnecting. New orders may be missing."

### Manager (laptop or tablet)

- The top row shows today's sales, the cash and card parts, order count and low-stock count.
- Below it: low stock, best sellers, flagged orders and sales by hour.
- Stock and Menu are separate pages in the header, for stock changes (S3) and item availability (M3).

### Head office (laptop or tablet)

- The top shows the sales of all branches, with cash, card, orders and flagged orders.
- Below it is one row for each branch, best sales first, with a bar to compare sales and a list of what is low now.
- Below 1000 px each branch becomes a block, with a name beside every number.

### Screen sizes

Checked in the mockup at 1920, 1280, 1024, 800 and 390 px wide.

| Width | What changes |
|---|---|
| 1700 px and up (TV) | Kitchen and manager text grows by about a quarter |
| 1000 to 1699 px | Main layout: four menu columns, three kitchen tickets across |
| 720 to 999 px (upright tablet) | Two menu columns with the order still beside them, two kitchen tickets across |
| Below 720 px (phone) | One column. A bar at the bottom shows the total and jumps to the order |

## States every screen needs

Loading, empty, error and offline. Example of an empty kitchen: "No orders waiting."

## Accessibility

- Every control works with a keyboard and shows a clear focus outline.
- Every field has a visible label.
- Animations are short and turn off when the device asks for reduced motion.
