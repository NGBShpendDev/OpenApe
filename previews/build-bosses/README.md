# Mudtopia · Four frontier bosses

At level 10 the spread between the fastest and slowest build averages fell from **4.74 to 2.80 seconds**. Staff gained the most time, especially against Razz. Warden exchanged speed for safer counters. These are simulation times from scripted Chrome runs, not a prediction of a player's clear time.

## Level 10 clear times in seconds

| Build and gameplay still | Vulkran | Veyra | Orrus | Razz | Old mean | New mean |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Stormcaller](boss-elements.jpg) | 8.58 | 8.58 | 9.79 | 11.91 | 8.42 | 9.72 |
| [Blood Ape](boss-staff.jpg) | 10.78 | 9.34 | 10.68 | 12.43 | 12.75 | 10.81 |
| [Iron Guardian](boss-warden.jpg) | 10.66 | 10.18 | 11.33 | 15.30 | 11.54 | 11.87 |
| [Sky Reaper](boss-sky.jpg) | 9.19 | 8.25 | 10.77 | 10.77 | 9.24 | 9.75 |
| [Shadow Wizard](boss-magic.jpg) | 9.02 | 7.28 | 8.56 | 11.40 | 8.01 | 9.07 |

The old means use a control run with the new contact, damage, combo and phase rules disabled. The new means use the same rotations. Each cell represents a single fight per quality setting, rounded to hundredths. All 60 normal and 60 low-quality fights ended in wins. Every pair activated at levels 3, 5 and 10.

## Timing and defense

The level 10 input test added a 240 ms pause between actions. Without manual evasions the builds won 18 of 20 matches. Sky fell with 67 HP left on Veyra and 261 HP left on Orrus. Allowing a sideways dodge in the last 180 ms of a threatening attack after landing the combo brought the result to 20 of 20. Iron Guardian avoided damage in its four fast runs, but took hits in three of the slower runs. Its shield rotation warrants further human playtesting.

## Method and limits

The [Chrome test](../../test/build-bosses.mjs) starts each fight 8 m away in the boss's home arena. It unlocks story gates, isolates the boss from other monsters, disables automatic dragon support, and uses the same dark companion, starter equipment, full resources and zero camp wards or meals. Each build learns its two branch gates and prerequisites. The starting level is set before combat. XP, boss health, phase changes, earned healing, ally story effects, and victory rewards use the game rules. Victory refills HP, so the [raw results](results.csv) track the lowest remaining HP and net decreases during simulation steps. Input 6 in the CSV represents the Z ultimate. F is dodge.

The test runs the combat update at 40 ms steps, through the game's input handler, without waiting for real time between frames. Rendering samples come from the player camera after the first combo against Razz. Level 10 normal samples used 338–370 draw calls for the entire scene. The CPU field measures one draw submission on the test machine and cannot establish sustained FPS. The [Blender study](../pair-contact-poses.png) shows the windup and contact in both activation orders. The [five silhouettes](../paired-arts.png) share a 21 KB GLB.

These scripted fights test contact, resource use and encounter timing. They do not cover mixed enemy crowds, player reaction variability, or every gear loadout.
