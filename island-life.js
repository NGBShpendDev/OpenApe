import {hour,readTime} from './calendar.js'

// A keeper, a stallholder and a pathfinder per island. Each has a daytime
// and a night line. The last pair belongs to the warden before and during combat.
export const voices=[
 [
 ['I owe Pico a coin. That little dot I named yesterday was a gull.','Look just past my finger. See the gap? A star used to live there.'],
 ['Star charts, half price if you can fold one properly.','Nell pays me to stay up and count. I lost my place at forty.'],
 ['Always bring a second compass. Mine disagree on principle.','Walk by the reflection. The sky itself can lie.'],
 ['At dawn I reel the stars back in. At dusk I let them out, one by one.','You have walked into my sky. Which light will you put out?']
 ],
 [
 ['The trick is to let the frost bite the silk before the dye does.','Hear that? My loom keeps weaving long after I stop.'],
 ['Touch the blue skein. Cold as river stones, soft as a sleeping moth.','I save the crooked lengths for quilts. Nobody sees a seam in the dark.'],
 ['A moth lands on your sleeve, you stand still. That’s our first law.','I carry a shuttered lamp. An open flame would empty the crypt.'],
 ['By day I wrap my young in snow. The loom is theirs until moonrise.','One tug and the whole mountain will know where you stand.']
 ],
 [
 ['A slow breath is worth two strong arms down there.','I still set a third place for my father on a spring tide.'],
 ['Salt by the pinch or by the barrel? I’ve a thumb in both trades.','Anything you buy at night comes with a ghost story.'],
 ['Count the bells between waves. Dive on the third.','Those lights under the water are helmets. Most are empty.'],
 ['I keep the drowned names in order. Each tide brings me another.','Halt. Declare every breath you intend to take.']
 ],
 [
 ['Otto calls it yellow. I can show you twelve different yellows.','I keep a last bit of noon in my pocket for the walk home.'],
 ['If Kes sends you for more glass, tell him I’ve run out of sand.','Fine, I saved one pane. Don’t tell Kes.'],
 ['Follow the shortest shadow to the kiln.','When the sun goes down I mark the cool stones with chalk.'],
 ['The kiln cools every evening. I remember what it cost to light it.','Hold still, little shadow. Let me see what made you.']
 ],
 [
 ['If I forget your name, tell me what grows near your door.','The sprouts are asleep. We can whisper.'],
 ['I trade in cuttings. Coins never put down roots.','These little caps open only when somebody sings off key.'],
 ['A root lifted the south road last week. We call it a bridge now.','The forest counts our footsteps. I walk home backwards.'],
 ['In daylight I tend the roots. At night they sing their names to me.','One more voice for the choir. Breathe in.']
 ],
 [
 ['I can tell who built a boat by the sound of a dropped nail.','If I stop hammering I can hear the wreck knocking back.'],
 ['Every bolt here survived a shipwreck. That’s my guarantee.','I keep the good iron under my pillow. Rust never sleeps.'],
 ['Stay off the red seams. Last week I lost two perfectly good boots.','Listen for the double hiss. That’s when the boilers vent.'],
 ['First shift stokes the fires. Last shift counts the rivets. I work both.','Hands clear. I’m opening every valve.']
 ],
 [
 ['I sleep at noon. The fog keeps better hours than the sun.','A boat answered my whistle once. It was my own boat, lost ten years.'],
 ['I sell bells by sound. Close your eyes and pick one.','The quietest bell is the expensive one. The reef can hear it.'],
 ['Tie a knot for every turn. Untie them on the way back.','If you hear your name twice out there, don’t answer either time.'],
 ['While the village sleeps, I carry its voices from rock to rock.','Say your name. I will give it back to you twice.']
 ],
 [
 ['Every watch starts with two bowls of tea. Even when I’m posted alone.','Lo wants a quiet watch. I want to hear every cricket.'],
 ['Tea first. Business after the second cup.','Take the warm flask. Bring it back at the change of watch.'],
 ['I know every shortcut except the one Teo takes to catch me.','One knock for a friend. Two if you’ve brought supper.'],
 ['I walk the boundary at sunrise and again at dusk. Nothing crosses alone.','You have no second. Who will carry your warning home?']
 ]
]
const trades=['Charting the sky','Winding silk','Checking the tide','Focusing the sun','Nursing seedlings','Setting rivets','Testing signals','Drilling the watch']
const rituals=[
 ['Collecting the last stars','Drifting above the well','Lighting the constellations','Tracing the midnight sky'],
 ['Gathering frost','Sheltering the brood','Unwinding silk','Weaving the winter veil'],
 ['Patrolling the reef','Sorting the tribute','Counting the tide','Standing guard'],
 ['Kindling the kiln','Basking in the heat','Banking the fire','Sleeping by the embers'],
 ['Sowing spores','Tending the roots','Calling the choir','Listening to the soil'],
 ['Priming the pumps','Feeding the boilers','Checking the valves','Venting steam'],
 ['Returning to the reef','Resting in the deep','Sounding the passage','Guiding lost voices'],
 ['Walking the boundary','Grazing the fern beds','Inspecting the guard','Keeping vigil']
]
const jobs=[
 ['Inspecting deliveries','Counting stock','Closing the stall','Taking inventory'],
 ['Reading tracks','Patrolling the quay','Lighting the path','Walking the night watch']
]
export function shift(time,i,j){
 const h=(readTime(time)/hour+24-((i*3+j*5)%7)*.11)%24
 return h<5||h>=21?3:h<9?0:h<17?1:2
}
export function routine(time,i,j){
 const m=shift(time,i,j)
 if(j===3)return rituals[i][m]
 if(j)return jobs[j-1][m]
 return [i===6?'Finishing the night run':'Opening the guild',i===6?'Resting after watch':trades[i],i===6?'Preparing the night run':'Checking the guild lamps',i===0||i===6||i===7?trades[i]:'Resting by the fire'][m]
}
export function localLine(time,i,j){
 return voices[i][j][shift(time,i,j)>=2?1:0]
}
// Separate lanes leave the central log and causeway clear. Locations are in
// the island's radial/tangential frame, mirrored to match its architecture.
const stations=[
 [[471,4.8],[468,5],[471.9,5.8],[466.9,3.4]],
 [[463.5,-4.6],[460,-5.6],[457.3,-5.1],[462.4,-4.4]],
 [[455,3.5],[462,3.9],[453.6,4.3],[459,4.7]]
]
export function station(time,i,j){
 const phase=shift(time,i,j),[r,u]=stations[j][phase]
 if(j!==2)return [r+(i%3-1)*.42,u]
 const h=readTime(time)/hour%24
 // Pause at each end to read the trail, with a longer night patrol.
 const cycle=(h*1.87+i*.37)%1
 return [cycle<.5?r:phase===3?448:phase===1?453.6:463,cycle<.5?u:3.4]
}
