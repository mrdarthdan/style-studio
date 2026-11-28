# ✨ Style Studio

A creative studio game for kids, made of modules:

- **👗 Dress Up** – make a girl or boy avatar with hairstyles, makeup, outfits, shoes, accessories and fun backgrounds.
- **🛏️ Room Designer** – design a bedroom, decorate it, then move one of your avatars in.
- **🐾 Pet Studio** – design a pet (puppy, kitty, bunny, unicorn, dragon, hamster), then bring it home to your room.
- **⭐ Style Challenge** – dress up for a theme, tick off the checklist and earn up to 3 stars per challenge.
- **🎤 Fashion Show** – your looks walk the runway with music while pet judges hold up scores.
- **🖍️ Coloring Studio** – 9 tap-to-fill pictures, a 24-color palette, a magic rainbow brush, eraser and undo.
- **💅 Nail Salon** – nail shapes, polish, patterns and nail art for all nails or one at a time, plus rings and bracelets.
- **🧁 Cake & Cupcake Bakery** – cupcakes or layer cakes with flavors, frosting, toppings and toppers; make a wish and blow out the candles.
- **📖 Story Maker** – cast your avatars and pets, build a picture book page by page (13 places, 18 props, 8 facial expressions, speech bubbles), get help from story ideas, a beginning/problem/solving/ending guide and a word bank, tap 🎤 to talk instead of typing (story text and speech bubbles; Chrome, Edge and Safari), then read it like a book with page turns and read-aloud.
- **🏅 Sticker Book** – 25 achievements earned by playing across every studio; each unlocks a sticker to place on the sticker book pages.

**Play it:** https://darthdan.vpages.site/style-studio/

## Dress Up
- **Me** – skin tones, eye colors, lash styles, and a name for your star
- **Hair** – 9 styles (long, bob, ponytail, pigtails, top bun, space buns, curly, braids, pixie) in 12 colors
- **Makeup** – eyeshadow, blush, lip color and face sparkles
- **Clothes** – 7 tops, 6 bottoms, 5 dresses, 7 kinds of shoes, each in 12 colors
- **Extras** – tiaras, bows, hats, cat ears, unicorn horn, glasses, necklaces, earrings, and something to hold
- **Places** – 8 backgrounds: bedroom, beach, castle, stage, park, space, snow day, candy land
- **Surprise** for a random look, **Save Look** to keep favorites in the closet, **Show Off** for a runway with confetti
## Room Designer
- **Walls** – 12 paint colors and 8 wallpapers
- **Floor, window, bed, rug, lights** – 7 floors, 4 window shapes with 6 views and curtains, 5 beds (cozy, princess canopy, bunk, cloud, heart), 7 rugs, 6 kinds of lights
- **Decorate** – 27 things to add (furniture, toys and pets, wall decor, plants); drag them anywhere, resize, flip, recolor, layer, remove
- **Move In** – put your current look or any saved look into the room
- **Surprise**, **Save Room**, **Show Off**, and a closet of saved rooms

## Everywhere
- **Accounts** – sign in (email or Google) to keep your closet in the cloud and see it on any device

## Tech
Plain HTML, CSS and vanilla JavaScript with hand-drawn inline SVG art. No build step.

```
index.html        page shell + home screen; wires the modules together
css/style.css     all styles
js/art.js         avatar artwork (shared by every module)
js/room-art.js    room artwork and the decoration catalog
js/core.js        storage, sound, accounts, cloud closets, progress, studio registry, navigation
js/kit.js         makeStudio(): the shared layout, option tabs, closet and buttons for a standard studio
js/dressup.js     Dress Up            js/room.js       Room Designer
js/pets.js        Pet Studio          js/challenge.js  Style Challenge
js/fashion.js     Fashion Show        js/coloring.js   Coloring Studio
js/nails.js       Nail Salon          js/bakery.js     Cake & Cupcake Bakery
js/story-art.js   story scenes + props js/story.js     Story Maker
js/stickers.js    Sticker Book and achievements
```

Achievements read `Track` counters from `core.js` (`Track.hit('name')` bumps a counter in Progress; saves, Show Off, Surprise and studio visits are counted automatically) plus closet sizes and challenge stars.

To add a studio: write `js/<studio>.js` that calls `makeStudio({...})` (or `registerStudio({...})` for a custom layout), then add its `<script>` tag to `index.html` before `Core.start()`. Its home card appears automatically. Signed out, saved creations stay in the browser's `localStorage`. Signed in, they are stored in Supabase.

## Supabase

Style Studio uses an existing Supabase project's auth, so the same accounts work across apps. It adds four tables: `stylestudio_looks` (avatars), `stylestudio_rooms` (same shape, with a `room` column and a 50-room cap), `stylestudio_items` (pets, coloring pages, nail designs, bakery treats and stories; one row per item with a `kind`, a `name` and a `data` object, up to 60 per kind) and `stylestudio_progress` (one row per account holding challenge stars, activity counters, earned stickers and sticker placements). All use the same owner-only row level security:

```sql
create table public.stylestudio_looks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  avatar_name text check (char_length(avatar_name) <= 40),
  look jsonb not null check (jsonb_typeof(look) = 'object' and pg_column_size(look) < 8000),
  created_at timestamptz not null default now()
);
alter table public.stylestudio_looks enable row level security;
-- select / insert / update / delete policies: (select auth.uid()) = user_id, for the authenticated role only
```

A trigger caps each account at 100 saved looks. When someone signs in, any looks saved on that device move into their account. To point the game at a different project, change `SB_URL` and `SB_KEY` (the publishable key) in `index.html`.

Serve the folder with any static web server to play locally (e.g. `npx serve .`).

## iPhone and iPad app

The same files, wrapped with [Capacitor](https://capacitorjs.com/) and built by GitHub Actions. Every push to `main` runs **Actions → Build iOS app**, which makes an unsigned `StyleStudio.ipa` (in the run's artifacts, kept 30 days). Install it with AltStore or Sideloadly using your Apple Developer account; the install lasts a year. It runs as a real app, so Guided Access works the way it does for any app.

What's different in the app:

- **Works offline.** supabase-js and the Fredoka font are built in (`scripts/build-www.mjs` swaps them in for the CDN copies), and saves stay on the device as on the web. Signing in still needs a connection.
- **🎤 Talk in Story Maker** uses Apple's speech recognition through `@capacitor-community/speech-recognition`. `native/speech.js` gives Story Maker the same `SpeechRecognition` it uses in the browser, so `js/story.js` is unchanged. iOS asks once for the microphone and speech recognition.
- **Google sign-in is hidden**, because it needs a web page to return to; email sign-in works (`native/app.css`).
- The page doesn't zoom, keeps clear of the notch and home indicator, and doesn't offer text selection outside text boxes.

The web version is unchanged: everything app-only lives in `native/` and is added only to the app's copy of the page.
