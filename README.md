# When & Where

**One old photo a day. When was it taken, and where?**

When & Where is a daily guessing game that lives in a subreddit. Each day a new post brings one historical photograph. You spin in a year, drop a pin on a world map, and have five tries to get both.

## How to play

1. Open today's post and tap **Play**. You start zoomed in on a small detail of the photo.
2. Pick a **year** with the wheels (century, decade, year).
3. Drop a **pin** on the map where you think it was taken.
4. Read your clues and try again:
   - **Year:** earlier or later, coloured by how close you are (red, orange, yellow, green, then exact).
   - **Place:** how many km away, an arrow pointing the right way, and a tick when you have the right country. A pin within 150 km counts as found.
5. Every miss zooms the photo out a little, so each try shows more.

Find both the year and the place, or use all five tries, and the full photo is revealed with its story and credit.

New players don't get a rulebook. The game opens on the photo and shows one short hint at each step. The full "how to play" is behind the **?** button.

## Scoring

Up to **100 points for the year** and **100 for the place**, from your best try. Points fall away smoothly: nothing for a year 40 or more off, or a pin 6,000 km or more away. A pin within 150 km scores full marks. Get both with tries to spare and you earn **10 bonus points per spare try**, so a perfect first-try day is worth 240.

## Played together, on Reddit

- **The crowd:** after you finish, see where everyone dropped their first pin and which decades they guessed. Before that it's hidden, so nobody's guess is spoiled.
- **Comments:** one tap posts your spoiler-free result grid as a reply under the day's pinned comment, so the discussion collects in one thread. It only posts when you tap it.
- **Leaderboard:** a live top 5 in the game, and an hourly top 5 in the pinned comment. Ties go to fewer tries, then to whoever finished first.
- **Streaks and flair:** play daily to grow your streak. Your user flair shows your level (Tourist, Explorer or Time Traveller, from your average score) and your streak.
- **Come back tomorrow:** the end screen counts down to the next photo and offers a one-tap **Join** for the subreddit, so tomorrow's photo lands in your feed.
- **Photo album:** every past day's photo, answer and how the crowd did.
- **For moderators:** a new post appears every day at 00:00 UTC on its own. Mods can queue their own photo (upload, credit and source link) from the subreddit menu, and it is used before the built-in set.

## The photos

The built-in set has 35 photographs from 1862 to 2011, taken in 18 countries on six continents. They range from famous landmarks to ordinary streets. Every one is **public domain or openly licensed** (CC BY), with the year and place checked against the archive record. The credit and a link to the source are shown with the answer.

Today's answer never leaves the server until you have finished.

## Built with

[Devvit Web](https://developers.reddit.com/docs): React, Tailwind and a hand-drawn world map (d3-geo, world-atlas) in the post; Hono and Redis on Reddit's servers; the scheduler, comments, flair and subscribe APIs.
