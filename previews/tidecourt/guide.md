# Tidecourt combat guide

Open **K → Tidecourt** or press **backslash**. Choose the school you want to study. Entering the court borrows that style, both apex moves and the mastered art of your current weapon. Escape returns you to your original style and location. In the field, B cycles styles. Your existing numbered moves still work.

## First spar

- Tap **comma** for a light attack, **period** for a heavy. In the book, turn on **Mouse combos** for left click, Shift + left click and middle click. Your original primary stays on **1**.
- Try light → light → light, then heavy → light → light. Replace the last hit of either with a heavy. Hold A or D for a sweep or S for a retreating strike.
- Land light → heavy to launch. Use light in the air, then heavy to dive. Sky gets more air links.
- Time your next press 95–225 ms after contact for 16% extra power and four energy. A timed finisher opens the heavy branch again.
- Hold heavy for at least 440 ms to charge. Release in the gold band at 620–840 ms for the perfect strike.
- Tap **X** just before impact to parry, or hold it to guard with stamina. Guarding stops stamina regeneration. Press **F** to dodge. Follow an evasion, block or perfect defense with light or heavy to retaliate.
- Press **N** for the next drill and **R** to reset. The last three drills send timed strikes. The meter reports damage against unarmored targets. The average uses the interval between the first and latest impacts with a one-second minimum.

## Progression

Each first drill clear grants three insight to its school. Training never drops loot or awards weapon XP. Field hits build weapon and style experience. Choose a foundation immediately, a technique at eight insight and an apex at 24. Switch options freely. Use **V** in training to compare both apexes.

Press **semicolon** for a weapon art after six confirmed attacks with the weapon. At 24, earn all three seals by landing a finisher, a perfect charge and a perfect-defense counter. Follow a combo opener or defense with a mastered art for an extra strike.

Mix two different elements on one foe within four seconds. Open the Elements tab for all 15 pairings. Light and heavy attacks in Elements are a quick way to test them.

Land a fully charged **Z**, then cast a trained dragon ultimate with **6** at full dragon charge within five seconds. The dragon answers your first Concord. At two successful casts the hero adds a crossing strike. At six, the next cast gains a conditional finale. Open **O → Concord** for each pairing’s progress and condition.

## Local checks

Run `node --test test/tidecourt.test.js`. With a local game server on port 4173, Chromium and Puppeteer configured, run `node test/tidecourt.mjs` and `node test/concord.mjs`. Both browser checks use temporary saves. The Blender scripts in `blender/tidecourt/` reproduce the arena and evaluate the live skeletal poses.
