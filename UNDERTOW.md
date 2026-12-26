# The Uncounted

A ticket in Ivo’s cashbox bears his own signature. He remembers standing on the bank. Follow the money from Lantern Mire to the foundry and find out why six children remember a seventh passenger.

## Starting on a new or returning character

1. Open **J → Undertow → Crown** and track **The passenger who paid twice**.
2. Approach Ivo in Lantern Mire and press **E**. Choose the diamond beside the title. You can also open the chapter while standing near him and choose **Speak with Ivo**.
3. Read the brass and teal registers along the roads. Each first reading earns foraging XP. **Lost leaves** keeps the text. Four leaves carry watermarks.
4. Visit the people named on the next lead. If an investigation calls for a particular hour, **Esc → Pass time** lets you wait. Dawn readings work from 05:00 until 09:00. Night readings work from 19:00 until 05:00.
5. Follow another lead whenever you like. **My leads** keeps accepted and resolved stories. **Resume campaign** brings back the Crown objective. Ordinary gathering and field victories count for every active lead that currently needs them.

Chapter two opens after a guardian seal. Later chapters follow Sage’s rescue, the coronation, the three outer victories and the original decision in **The Hollow Sun**. You can finish the old campaign first. Each new chapter has a replayable bell echo with Sage. The new scenes have subtitles and animated performances. The original recordings remain in the Crown memories.

## People, companions and allegiances

**People** shows where to find each character, what they like, their current activity and their opinion of you. Visit them in person to offer a preferred gift once per game day. Friendship opens personal missions. Trust can replace a fight with a favour. Personal reputation and faction standing determine who will share provisions. Loyal friends share more.

| Companion | Home | Recruitment story | Field ability |
| --- | --- | --- | --- |
| Bram | Cinderbridge | A coat with two names | Intercepts a hit every 35 seconds, improving to 22 |
| Kel | Snowbell | Return to sender | Restores 16 mana per field victory, improving to 32 |
| Idra | Glowcap Hollow | Mud on the ceiling | Restores up to 8 health per field victory, improving to 16 |

Invite one companion at a time. Travel together at friendship 3 to start their personal story. They wait during activities such as mounted travel and trials. Send a companion home from **People**.

The **Cinder Watch** clears mist and tends wounds. The **Free Keels** expand market hours and discount equipment. The **Choir of Names** shelters settlements from storms. The latest settlement decision determines the standard on its road. Eight household decisions also open daily provisions that persist under later leadership.

Check **Factions** for three commissions per order. Completing an order’s line with at least 5 standing lets you pledge. Only one pledge can be active. Opposing an order may suspend its benefit. Gifts and service can repair standing.

## Development

- `undertow-tales.js` contains six chapters, twelve village stories, three companion missions, nine commissions, two secret histories, alternate routes, witness dialogue and the registers.
- `undertow.js` manages progress, choices, scheduled activities and district effects. It adds a separate `save.undertow` record. Story IDs, chosen routes, objective steps and readings persist across sessions. The original ending remains in `save.story.ending`.
- `undertow-ui.js`, `undertow.css`, `undertow-world.js`, `undertow-camera.js` and `undertow-scenes.js` connect the journal, locations, encounters and cinematics to the existing game.
- `blender/undertow.py` builds the register and three standards in an isolated Blender process. It exports `art/undertow.glb` and renders `previews/undertow/folio.png`.
- Run `node --test test/undertow.test.js` for story progression and `node --test 'test/*.test.js'` for the unit suite. With the local game server running, `node test/undertow.mjs` uses Puppeteer and an isolated browser profile. Set `CHROME_PATH`, `PUPPETEER_CORE` and `PORT` if necessary. The browser test shortens journeys between locations and uses a completed save fixture for the scene gallery.
