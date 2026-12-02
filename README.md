# wearwise — functional UCD research prototype

**Version:** 1.0 · 26 November 2026

A mobile-first, high-fidelity reconstruction of the supplied `Video.mov` (2 min 24 sec) and the supporting `Copy of Design.pdf`. The video takes precedence over earlier sketches. This is a research prototype, not a live marketplace or an installed browser extension.

## Try it online

- App: https://khaj123.github.io/Wearwise/
- Demo shop with live notifications: https://khaj123.github.io/Wearwise/demo/store.html

No installation is needed. The demo shop has the wearwise notifications built in, so anyone who opens the link sees them, on desktop, in the shop's Phone view and on a real phone. Each visitor's data stays in their own browser. Notifications shown in the shop also appear under the app's bell. If the browser extension is installed, it takes over and the built-in copy steps aside, so only one pop-up shows.

## Run the prototype

### Quick start (no installation)
1. Open `Wearwise_Prototype.html` in Chrome, Edge or another modern browser. The HTML contains the application, styles and all product photographs.
2. Choose **Create account** using the prefilled sample details, then select shopping-assistant priorities and finish setup.
3. To access the simulated extension and daily outfit notification, go to **You → See it in action**. The icon next to the wearwise logo also opens the shopping-assistant preview.

### Edit the source in VS Code (recommended for the project submission)
1. Extract this ZIP into a folder, then open that folder in VS Code.
2. In the VS Code terminal, run `python -m http.server 8000` (on Windows, use `py -m http.server 8000` if needed).
3. Open `http://localhost:8000` in a browser. Stop the server with Ctrl+C when finished.
4. Edit `app.js` for the catalogue, interaction logic and screens; `styles.css` for the visual design; `index.html` for the entry point; `assets/` for imagery.
5. Run `python build.py` to regenerate the self-contained HTML version after any edits.

The implementation deliberately uses standard HTML, CSS and JavaScript instead of React, so no npm installation or framework setup is needed. There are no runtime third-party dependencies or network requests. A static web host can publish the `index.html`, `app.js`, `styles.css` and `assets/` folder together; no backend is necessary. No site has been deployed as part of this delivery. For a research link, upload the static project to a university-approved host. Use a fresh browser profile or reset the demo between participants.

## Browser extension (shopping assistant)

The `extension/` folder is a working Chrome/Edge extension (Manifest V3). It shows the wearwise pop-up on shop product pages.

1. Start the app as above (`python3 -m http.server 8000`) and open `http://localhost:8000`.
2. In Chrome or Edge go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder.
3. Reload the app tab and complete setup. The extension reads your preferences, wardrobe and wishlist from the app automatically.
4. Open `http://localhost:8000/demo/store.html`, a fictional shop with a trench coat, a linen shirt and a hoodie. A pop-up appears at the top right when:
   - a cheaper, kinder alternative passes **every** preference you turned on (same rules as the in-app preview), and/or
   - you **already own** something similar. **Style it** goes straight to outfit inspiration for that piece (user feedback, slide 109).
5. The pop-up appears in the top-right corner. **View in app** opens the cheaper option in wearwise, **View outfit inspiration** opens Inspo for the piece you own, and **×** dismisses a card.

The toolbar icon shows what was found on the current page, your synced preferences, and a switch to pause pop-ups. On other shops, the extension reads standard schema.org `Product` data (or product meta tags) and only reacts to clothing in GBP. Alternatives come from the sample catalogue in `data.js`, not live listings.

`data.js` holds the catalogue and matching rules shared by the app and the extension. After editing `data.js`, `assets/`, `app.js` or `styles.css`, run `python3 build.py`. It rebuilds `Wearwise_Prototype.html` and copies `data.js` and `assets/` into `extension/`.

## Design iteration (branch `Rutvi`)

- **Colour palette (slide 108):** every UI colour now comes from the seven palette colours. The bottom bar is #905560, selected buttons, switches and ranges are #526D1B with a #905560 border, surfaces like the search bar are #D6E0C1, and alerts and price-drop tags are #CC5500.
- **Readability (heuristic severity 3.7):** small labels, meta and supporting text are larger and use the full ink colour.
- **Sustainability claims (3.3):** tags now say *Second-hand* or *Verified brand*, not just "Sustainable". Every product has a "Why it's labelled sustainable" panel with the Good On You rating or the second-hand reason, plus a link to how ratings work.
- **Total price (3.3):** cards, product pages and the wishlist total show the price including delivery, with the item + delivery breakdown.
- **Filters (2.7):** a summary bar at the top of the filter sheet shows the selected filters and a reset button.
- **Seller information (2.7):** the seller, platform and condition sit directly under the product name.
- **Preferences (2.3):** shorter explanations, and enabled preferences are outlined in green.

### Iteration 2 (team feedback)

- **Good On You ratings only on new items.** Second-hand items from Vinted, Depop and eBay show a second-hand explanation and no brand rating.
- **Sustainable brands.** The Shop screen has a "Sustainable brands" row with only brands rated **Great (5/5)**, using sample ratings. Tap a brand to see its pieces. The filter is now "Sustainable brands only".
- **Reset filters.** Shop and outfit filters always show a Reset button, at the top and next to "Show pieces".
- **Baby-pink product cards** on Shop and Saved.
- **Photo background (Add to wardrobe).** Original, White and Cream now preview instantly. Detection learns the background colours from the photo's edges, so it copes with textured or slightly uneven backgrounds. If it can't find a plain background, it says so and keeps the original.
- **Demo shop on mobile.** The shop works at phone width, and a "Phone view" button frames it like a phone on a laptop. The extension pop-up switches to a compact layout at phone widths.

### Iteration 3 (notifications everywhere)

- **More clothing.** The app catalogue has 14 pieces: new second-hand hoodie, tea dress, slip dress, camel coat and tee, plus MUD Jeans, rated Great. The demo shop has 9 products (trench, shirt, hoodie, knit, jeans, two dresses, boots, scarf). Each has at least one cheaper second-hand option, and 7 of them also match something in the starter wardrobe. Extra product photos are recoloured versions of the originals (`assets/*_sage`, `*_black` and so on).
- **Notifications in the app.** Every pop-up the extension shows is also saved to the app's **bell** (top right of Shop), with a "new" count. The list shows the shop product, the cheaper option (View) and anything you already own (Style it), plus today's morning outfit alert.
- **Cheaper option on product pages.** Product pages in the app show a "Cheaper option" banner when a cheaper item of the same type matches your preferences.
- **In-app preview covers every product.** You → Browser shopping assistant lets you pick any demo-shop product.
- **Phone view is the user's choice.** It stays on while you move between products, and after reloads, until you switch it off. 

### Iteration 4

- **Colours:** the slide 108 palette is applied strictly. Product cards are #905560 with a cream image area and cream text.
- **Shop:** the "Sustainable brands" row is removed. The "Sustainable brands only" filter stays.
- **Learning your taste (Inspo):** after two or more kept outfits, a panel appears, e.g. "You lean minimal — showing more of that, less tailored." Kept outfits add to their style tags and passed outfits subtract. Outfits you haven't seen yet that match your taste are shown first.

### Iteration 5

- **Extension pop-up redesigned** to match the team's notification design, pinned to the top-right corner. A "Cheaper · kinder" card shows the alternative, its price and delivered total, green ✓ reasons and **View in app**. An "Already yours" card shows the owned piece, "Free to rewear" and **View outfit inspiration**. When both apply, the cards stack.

### Iteration 6

- **Product cards** are cream (#F5F5DC) with brown text, and turn #905560 with cream text on hover or keyboard focus.
- **Filter wording:** "Sustainable brands only: new items from brands rated by Good On You".

### Iteration 7

- **Notification price:** the pop-up shows the delivered price large, with the original price crossed out and an orange "Save £x" tag. At phone widths (including the demo shop's Phone view), it becomes a small phone-style banner: app icon, "wearwise · now", title, price and a photo. Tap it to open.
- **Inspo:** ♥ sends the card flying right with a green "Outfit kept" message, and ✕ sends it left with an orange "Outfit passed" message. You can also drag the card with a mouse or finger; a KEPT or PASSED stamp fades in as you drag. "Learning your taste" appears below the ♥ / ✕ buttons after two kept outfits.
- **Wardrobe photos:** after uploading, drag over the photo to highlight the item. White or Cream then cleans it up into a square, product-style photo. Plain backgrounds use colour detection, which works offline. Busy photos, such as someone wearing the item, use Google MediaPipe's clothing segmentation (Apache-2.0). It loads from the web on first use: about 16 MB, from cdn.jsdelivr.net and storage.googleapis.com.

### Iteration 8

- **Photo finishing touches** (Add to wardrobe, after White or Cream): an Erase brush rubs out leftovers like skin or another garment, and Restore brings them back. There's a brush size slider, Undo, and a Shadow switch. The item is re-centred automatically, with a soft studio background and drop shadow, so uploads look like the other product photos. Changing between White and Cream keeps your edits. Small stray specks are removed automatically.
- **Notifications on phones:** the same card design as on desktop, scaled down, in the top-right corner below the page's top bar: product photo, highlighted price, ✓ reasons and the button. The delivered price is highlighted in orange.

### Iteration 9

- **Hands removed and filled in:** when a photo shows someone wearing the item, clothing detection also finds skin. Hands or arms overlapping the garment are removed, and the gap is filled with the surrounding fabric (texture-aware filling). The outline is smoothed so the item looks like a product photo.
- **Heal brush** (Finishing touches): paint over any remaining gap, and it fills with the fabric around it when you let go. Undo works for Heal too.

### Iteration 10 (public link)
- Notifications work for everyone: the demo shop loads the same pop-up code as the extension (web mode), so visitors without the extension see them too.
- New animation: cards slide in from the right with a soft settle, details follow one by one, the delivered price pops with a shine, and the Save pill pulses. On dismiss, a card slides out and the card below glides up. Reduced-motion settings turn all of this off.
- The extension's default app link is now the published site.

## Screen map and functionality

| Screen / flow | Implementation |
|---|---|
| Create account | Local demo identity; no real account or email transmission |
| Set up your shopping assistant | Affordability, style, material composition, second-hand switches |
| How do you dress? | Multiple style choices, summary and setup completion |
| Shop | Two-column photo grid (requested redesign), text search, category chips, filter sheet |
| Filters | Category, materials, budget, verified/second-hand choices and listing source; live result count |
| Product detail | Price, reference price, delivery, condition, size, materials and sample Good On You panel for new products |
| Buy on source | Clearly labelled simulated retailer/listing handoff; no invented live listing URLs or payments |
| Saved | Save/remove items with heart feedback, wishlist total and reference-price savings |
| Wardrobe | Seven starter items, category filters, upload/camera chooser, item details and removal |
| Add to wardrobe | Actual local image upload and resizing, item details and basic even-background replacement where feasible |
| Inspo | Outfit cards from the wardrobe, keep/pass buttons and horizontal touch swipes, style/occasion/season filtering, newly uploaded item combinations |
| You | Preferences, notification controls, demo previews and reset |
| Shopping assistant preview | Mobile top-right image-based notification, strict matching, dismiss or view in app; separate wardrobe reminder |
| Morning outfit preview | Simulated 7:30 notification and sample weather; opens outfit inspiration |

## Design provenance

- Video: account flow (0–36s), marketplace and filters (39–60s), product detail/wishlist (63–75s), wardrobe and outfit inspiration (78–105s), preferences and notification demos (108–143s).
- Portfolio page 4: all five focus-group participants selected the grid homepage. The revised homepage is the intentional layout change.
- Portfolio pages 7, 10–11: product-page intervention, photo preview, top-right mobile notification, dismissible controls.
- Portfolio page 15: repair and maintenance removed from scope in favour of the marketplace, shopping assistant and wardrobe.
- Portfolio pages 24, 28–29: the colour palette, previous realistic-photo grid and refinement decisions.

Palette: app `#F2F2E7`, cream `#F5F5DC`, ink `#5C4033`, dusty pink `#905560`, green `#526D1B`, sage `#D6E0C1`, alerts `#CC5500`. The prototype retains the video labels Shop / Saved / Wardrobe / Inspo / You, editorial serif headings and original wearwise wording where readable. Small details and some sample catalogue metadata were reconstructed from the low-resolution recording. Product photos are generated illustrative assets; they are not photos of real listings. The separate coat photograph is cropped from the supplied design portfolio.

## Recommendation rules

When shopping for the sample linen shirt (£35.99 with free delivery), the preview evaluates the sample alternative (£18 + £3.49 delivery). Every enabled constraint must pass:

- **Affordability:** alternative total cost must be strictly lower than the original total cost, not equal.
- **Style:** at least one selected style must match the alternative's sample style tags.
- **Material Composition:** at least one selected material must match the alternative's known material.
- **Second-hand Options:** if off, second-hand alternatives are excluded; if on, both new verified-brand and resale options are eligible.
- **Browser notifications:** if off, no notification is displayed.
- **Dismissal:** users can close the notification without blocking the retailer or purchase journey. A preview-only reset control is provided for testing.

Enabled style/material groups combine with AND; alternatives inside one group combine with OR. The “Already own similar” scenario is a separate wardrobe-reuse reminder, not a product-for-purchase recommendation, and is explained as such. Preferences are updated immediately; Save preferences validates selections and confirms the saved settings.

## Data and limitations

The catalogue and brand ratings are fixed illustrative data, not live availability or verified current ratings. No claim should be made that a listing is actually purchasable at these prices. No real account, retailer integration, checkout, payment, weather API, scheduled system notification, AI image search, AI wardrobe recognition or trained recommender is implemented. Image search asks participants to choose a relevant category after uploading a picture. Outfits use curated combinations plus simple rules for newly uploaded clothes; keep/pass is recorded locally. Background replacement uses colour detection for plain backgrounds and MediaPipe clothing segmentation for busy photos (needs internet the first time). The original reference video is low-resolution; wording and layout are faithfully reconstructed where legible rather than a pixel-perfect copy. The application is responsive, but the core UI is intentionally phone-sized.

All preferences, demo name/city, wishlist and uploaded wardrobe photos stay in browser localStorage when available. Email is not stored. If local storage is blocked, the application still works in memory for that session. Browser storage is not a secure database: use sample identities and non-sensitive images, obtain participant consent where required, and use **You → Sign out & reset demo** between sessions. The app does not collect research analytics or send data anywhere.

## Verification

The JavaScript passed syntax checking. An automated Chromium UI smoke test exercised account creation, toggles, styles, filtering, rating panel, save/remove flow, photo upload, outfit keep action, qualifying recommendation, notification dismissal and restoration, simulated source handoff, non-matching material suppression, wardrobe reminder, morning notification and reset without uncaught JavaScript errors. The restricted development browser could not navigate to local URLs; tests loaded the standalone HTML into a browser document and used an in-memory storage substitute. Real browser localStorage, hosting and device-specific compatibility should be confirmed before participant sessions. No full WCAG compliance or production-level security audit has been performed.

See `USER_RESEARCH.md` for suggested tasks and a short moderator checklist. See `tests/smoke.py` for the reproducible automated interaction test (requires Python Playwright and Chromium, but not required to use the app).
