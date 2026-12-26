// The ferry ledgers. Stable string keys are part of the save format.
export const orders={
 Watch:{name:'Cinder Watch',vow:'Keep the roads lit, even if the gate has to close.',gift:'Brass shield · 8% less damage on foot',color:'#ff996d'},
 Fleet:{name:'Free Keels',vow:'Give every passenger a berth, with or without papers.',gift:'River legs · 5 extra stamina per second',color:'#76edce'},
 Choir:{name:'Choir of Names',vow:'Let the people who were there write the record.',gift:'Resonance · 4 extra mana per second',color:'#cfadff'}
}
export const company={
 Bram:{quest:'wool',mission:'pardon',gift:'Intercept a blow every 35 seconds',lines:['I left my uniform hanging by the stove. Habit.','Hear the chain? I can tell a toll gate by ear.','You can sleep. I’ll take first watch.']},
 Kel:{quest:'post',mission:'address',gift:'Return mana after a field victory',lines:['If we get lost, send me a letter.','My ink’s thawing. That means we’re close.','I’ve started signing my own name again.']},
 Idra:{quest:'tracks',mission:'reed',gift:'Heal wounds after a field victory',lines:['Step where the reeds bend. The rest is mud.','Two sets of tracks. One of them doubles back.','I used to hate walking home alone.']},
}
// Model IDs refer to the existing rigged population.
export const people={
 Ivo:['dabney','Fleet','fish','I’ll swap you a story for a bit of supper.'],
 Rook:['duke','Watch','logs','Straight grain. My daughter can hear a knot.'],
 Siv:['granny','Choir','herbs','I press these between the pages. They hold the ink.'],
 Pip:['pip','Fleet','meals','Enough for two? I’ll save the other half.'],
 'Sir Fen':['warden','Watch','fish','My shield makes a fine frying pan.'],
 Tarn:['dabney','Watch','logs','Dry fuel. I can take an apprentice today.'],
 Olla:['granny','Fleet','fish','That’ll keep the gulls off the caulking.'],
 Bram:['warden','Watch','meals','I’ve been on duty since yesterday. Sit with me.'],
 Ansa:['granny','Choir','herbs','One leaf for the pot. The rest are for you.'],
 Venn:['duke','Choir','logs','I can get three pitches out of that.'],
 Kel:['pip','Fleet','meals','No crumbs on the letters this time. Promise.'],
 Miri:['pip','Choir','herbs','There are still seeds in the flower heads!'],
 Noll:['dabney','Fleet','logs','Two shutters and a little door.'],
 Idra:['warden','Choir','fish','You kept the skin. Good. I need it for stitches.'],
 Hett:['duke','Choir','herbs','A bookmark with a smell. Very clever.'],
 Rune:['pip','Fleet','logs','Even the shavings will catch a flame.'],
 Mael:['dabney','Watch','meals','My boys have been sharing a crust.']
}
export const ledgers={
 cost:['The chalk fare',7,21,'Lantern Mire','A child has drawn five people on a ticket for four. Under the fifth, a thumb has rubbed away the price. The paper smells of hot copper.','Ivo, in pencil · One more place. Charge it to my name.'],
 salt:['A wet payroll',-52,5,'Western causeway','The foundry paid the ferrymen in minutes of sunshine. On the last line the stamp reads PAID, but the envelope is heavy with salt.','Tarn · Copper for the clapper. Salt for the wound.'],
 dent:['A casting in sand',-210,-6,'Ashen Caldera','A little handprint beside a mould for a brass tooth. The maker filed away the seventh notch. A copper nail pins a drawing of a houseboat to the bench.','Rook’s daughter · If it can’t count past six it can’t turn the lock.'],
 red:['The red book',-246,-65,'Brass Finch road','The brass tally lists six prisoners, then a line of schoolroom sums. Four ferry captains signed the bottom with the same shaking cross.','Bram · No prisoners taken. Six dry shirts issued.'],
 cups:['The saucer map',154,5,'Eastern causeway','A ring of tea stains surrounds a tiny island of dry porcelain. A seventh mark only appears when you tip the page towards the light.','Ansa · One place left at the table for the one who counted.'],
 ice:['Music under glass',224,10,'Frostveil','Three lines scratched in ice with a spoon. The long note comes last. Written beneath them in a child’s hand, a question. Can a machine be homesick?','Siv · Hold the last note until somebody hears you.'],
 ink:['The reversed seal',241,86,'Salt Lily road','A letter sealed from the inside. Hold it to a lantern and the backwards text reads “I can hear you reading. Please finish the page.”','No signature. A ring of oil the size of a brass fingertip.'],
 roots:['The drowned orchard',-6,152,'Southern causeway','Each seed packet has a house number. A child has made windows in the paper so that the seeds can watch the river go by.','Miri · The orchard is a street. Plant it in order.'],
 lamp:['The wick diary',8,213,'Lumenwild','The ink is a trail of soot. The third line runs against the wind. A little brass moth has burnt a perfect silhouette in the margin.','Pip · Turn the lamp toward the trees. Count the answering lights.'],
 gate:['Orders at dusk',-6,-152,'Northern causeway','The seal of Mordane covers an earlier instruction. Heat brings the first order back. “Close the gate when the seventh bell is struck.”','Fen · I waited until dawn. Nobody rang it.'],
 tax:['Daylight, in arrears',7,-214,'Eclipse Reach','Debtor number seven is listed as an implement. Payment will be taken from its memory each year at the close of the parade.','Hett · This is a sentence, not a tax.'],
 lid:['Under the velvet',-6,-65,'Northern throne','The inside of a lid, lined with a torn page. Someone has scratched a harbour into the velvet, one little boat for each year in the dark.','Razz · The sea must be very crowded by now.']
}
export const cipher=['dent','ice','lamp','tax']
export const read=id=>({kind:'read',id})
const meet=(at,text)=>({kind:'meet',at,text})
const pay=(at,item,n,text)=>({kind:'give',at,item,n,text})
const hunt=(id,name,x,z,n=1)=>({kind:'hunt',id,name,x,z,n})
const craft=(id,n=1)=>({kind:'trade',id,n})
const watch=(id,period)=>({kind:'watch',id,period})
const answer=(at,text,options,correct,hint)=>({kind:'answer',at,text,options,correct,hint})
const fork=(at,text,other,ally,trust=0)=>({kind:'fork',at,text,other,ally,trust})
const ash=()=>hunt('ashknight','Cinder Knight',-211,8)
const ice=()=>hunt('iceshard','Rime Golem',233,5)
const wild=()=>hunt('thorncaller','Blight Oracle',0,232)
const dark=()=>hunt('shadeguard','Eclipse Warden',-20,-252)
// Each resolution names a beneficiary. Opposition, services and field standards
// derive from these decisions rather than separate copies of the same flags.
const vote=(order,label,after)=>({order,label,after})
const W=(label,text)=>vote('Watch',label,text)
const F=(label,text)=>vote('Fleet',label,text)
const C=(label,text)=>vote('Choir',label,text)
const tale=(id,title,by,lead,steps,a,b,more={})=>({id,title,by,lead,steps,choices:[a,b],...more})
export const campaign=[
 tale('fare','The passenger who paid twice','Ivo','I keep finding my name on the fare board. I was on the bank. You remember the last ferry signal? Last night something tapped it back from inside the cashbox.',[
 read('cost'),meet('Olla','A thumb can rub chalk away. Copper takes longer. Look at the pay packets along the old west road.'),read('salt'),
 answer('Ivo','The boat is slipping away. Tap the signal Sage taught the parade marshal.',['A long and a short','Two quick, one long','Three long'],1,'Two children run. Their father limps behind.')],
 F('Hide the captain’s signature','Ivo slips the ticket into his boot. The ferries will take people without papers.'),
 C('Enter Ivo in the public book','A crowd gathers. One by one the passengers sign under his name.')),
 tale('tooth','A tooth for the clock','Rook','My daughter stole a piece out of the royal counter. I put it back. The following winter six beds stood empty in our street.',[
 read('dent'),meet('Tarn','She filed down the seventh notch so the bell would never lock the gate. I covered for her. Your Majesty can do the same.'),
 fork('Bram','Recover the patrol’s iron counter','Ask Bram to lend his key','Bram',1),ash(),pay('Rook','logs',2,'A wooden tooth will give way under pressure. Bring two lengths. I can make it look like iron.')],
 W('Keep the gate under guard','Rook fits the counter. Bram posts a guard with a key on each side.'),
 F('Fit the breakaway tooth','A quiet crack and the line of skiffs is moving. Rook keeps the splinter in his purse.')),
 tale('seven','An empty place at tea','Siv','Six children came ashore. Every one of them remembers a seventh voice counting. Ansa insists that I set a place for it.',[
 read('cups'),pay('Ansa','herbs',2,'Steep the leaves twice. The heat lifts old ink. The seventh print is a circle, like the end of a rod.'),
 read('ice'),meet('Venn','That’s a parade rhythm. Every time we sang it, Razz stayed up a little longer. He used himself for a clock.')],
 C('Sing his name at the school','Children stamp the rhythm on the floor. The jailer and the rescuer have the same name.'),
 W('Seal the testimony until the trial','Siv closes the classroom doors. The children can speak without an audience.')),
 tale('nursery','A street that grows','Pip','The six empty beds belonged to seed gatherers. Someone planted their street in the wrong order. Now the roots are tearing the names off the houses.',[
 read('roots'),craft('foraging',2),meet('Miri','The last house had no door. A box sat there between parades. He called that street his home.'),
 watch('lamp','night'),answer('Pip','A light walks against the wind. How do you answer?',['Open the rear shutter','Blow out the lamp','Follow it into the reeds'],0,'Noll makes a shutter for the way back.')],
 F('Send the light downriver','A trail of little boats follows the reflection to a safe berth. Pip leaves one lamp ashore.'),
 C('Root the lamps in the orchard','The tree at the end of the street opens a yellow window. Something inside begins to count.')),
 tale('trial','The king’s last witness','Sir Fen','Mordane ordered me to shut the gate at the seventh bell. It never rang. I was praised for mercy. I have kept the medal long enough.',[
 read('gate'),meet('Hett','There is a clause under the royal seal. Find the original and bring it into the light.'),read('tax'),
 fork('Mael','Disarm the Warden carrying the warrant','Ask the Choir for safe conduct','Choir',2),dark(),read('lid')],
 W('Put Fen on the stand','Fen names every officer, starting with himself. The Watch replaces its oath with his confession.'),
 C('Read the charge against Mordane','The court hears how Razz paid with a year of memories each time he missed the count. Fen lays down his medal.')),
 tale('berth','A ticket to the sea','Ivo','Sage brought me the brass heart. Every time I ask where it wants to go it gives me the names of the six children. Never its own.',[
 meet('Rook','My girl is grown now. She made him a ticket. Will you ask the others to sign?'),
 meet('Siv','I have kept his cup warm.'),meet('Pip','I’ve put windows in the crate. No lid.'),watch('cost','dawn')],
 F('Set the heart aboard','At the river mouth a little brass hand taps the gunwale. Ivo sails past the last buoy. Nobody counts the passengers.'),
 W('Give him the bell tower keys','Razz takes the dawn shift. His first act is to take every lock off the doors. On Sundays Sage walks him to the water.'),
 {third:C('Let Razz choose his name','He signs the register himself. “Razz. Passenger. Coming back.” The three orders leave a spare key beneath his cup.')})
]
export const gates=['Speak with Ivo in Lantern Mire','Break a guardian seal','Free Sage from Razz','Claim the Mudwater Crown','Win the three outer embers','Resolve The Hollow Sun']
export const villagers=[
 tale('hammer','A dent worth keeping','Tarn','The foundry wants every bell to sound the same. A blind pilot finds her quay by one bad note.',[read('dent'),craft('woodcutting'),meet('Olla','I can make a sounding board from that cut. The pilot wants the old dent left alone.')],
 F('Keep the skip','The pilot finds her quay in fog.'),W('Tune the bell and carve a guide rail','The pilot runs a hand down the new rail.')),
 tale('keel','The widow’s copper','Olla','There’s a copper nail for every widow on my slipway. A collector has started prying them out.',[read('salt'),hunt('hellhound','Coaljaw',-149,-12),pay('Tarn','logs',2,'We can clad the whole keel before he returns.')],
 W('Give the copper to the patrol','Two watch boats take the night shift.'),F('Stamp each widow’s name on it','The next collector finds a hundred owners.')),
 tale('wool','A coat with two names','Bram','I found a uniform in the ashes. The name stitched inside is mine. The boy who wore it is still on patrol.',[read('red'),meet('Tarn','Bram lent out his coat when they were taking boys for the levy. Check the hem.'),pay('Bram','herbs',1,'A bitter leaf will lift the dye. There. My brother’s name.')],
 W('Employ him as a lookout','Bram puts down his spear and asks to see the road with you.'),F('Book his brother a passage','Bram folds the coat for the crossing. He offers to walk with you.')),
 tale('china','Winter service','Ansa','Six guests, seven cups, no tea. Bring the morning catch. I want to see who sets that extra place.',[craft('fishing'),watch('cups','dawn'),meet('Kel','I set it before my route. It’s for the postman who trained me. You never saw him sit down.')],
 C('Set a memorial place','The cup fills with flowers.'),F('Save it for the next runner','A tired stranger stops for tea.')),
 tale('pitch','The false spring','Venn','My lowest chime has gone sharp. The thaw is three weeks early and the ice cutters are still out.',[read('ice'),ice(),answer('Siv','Which chime carries under water?',['Reed','Wing','Shell'],2,'The lowest note has a home on the sea floor.')],
 W('Ring the evacuation','The cutters come back cold and furious, but alive.'),C('Retune the depth bell','A deep note travels under the lake. The cutters take the safe route.')),
 tale('post','Return to sender','Kel','This envelope has been following me for nine winters. I’d sooner face a golem than open it.',[read('ink'),meet('Ansa','That seal was pressed from the inside. Only a letter written in a box comes out that way.'),read('lid')],
 F('Read the letter together','Kel sounds out the last word. “Friend.” He asks to join your travels.'),C('Let Kel read it alone','When Kel returns he has packed for a long walk with you.')),
 tale('graft','A borrowed root','Miri','Two families claim the same tree. Each buried someone beneath it. Its roots have started lifting the graves.',[read('roots'),craft('foraging'),pay('Noll','logs',2,'A cradle between the branches will keep both urns safe.')],
 C('Carve both names','The families leave space for a third.'),F('Launch two seed boats','A new pair of saplings drifts downstream.')),
 tale('shutter','The backward lantern','Noll','My apprentice built a lamp that throws its light behind you. He vanished testing it.',[watch('lamp','night'),hunt('bogfiend','Mirecap',7,149),meet('Idra','He was walking backwards to lead the cubs home. His prints stop where the boat left.')],
 F('Fit the ferries with rear lamps','No cub will follow a dark boat.'),W('Light the watch road','The apprentice comes back to a new job.')),
 tale('tracks','Mud on the ceiling','Idra','There are muddy footprints on the nursery ceiling. The watch blames a child. A child with six toes and roots?', [read('lamp'),wild(),meet('Miri','The little roots hang upside down until the flood passes. I taught them that. Will you tell her?')],
 C('Keep the nursery secret','Idra offers to guide you along the hidden paths.'),W('Put the grove under guard','Idra picks a replacement and offers to scout ahead for you.')),
 tale('rent','Rent on a shadow','Hett','A clerk charged a dead man rent for the shade of his grave. His wife paid in daylight.',[read('tax'),meet('Rune','Look where the light went. The sentries have candles that burn in rain.'),pay('Mael','meals',2,'Feed my shift and I’ll bring the widow her candles.')],
 C('Expose the clerk','Hett hangs the receipt outside the hall.'),W('Keep the watch lamps and pay her pension','A regular envelope begins arriving on the first of the month.')),
 tale('wax','Light enough for pears','Rune','The last pear tree needs one warm night. Every wick I have belongs to the king.',[craft('cooking'),watch('gate','night'),meet('Mael','If you take my candle I must leave the gate open. I am trying to look disappointed.')],
 F('Leave the gate open','Travellers eat pears on the steps.'),C('Make a votive of the fruit','A new pear candle lights the archive.')),
 tale('bars','The open lock','Mael','A prisoner comes back each evening to sleep in a cell. He says it is the safest bed in the Reach.',[read('gate'),hunt('dreadling','Shade Imp',-9,-154),meet('Sir Fen','That was my cell before it was his. Turn the key from inside and the hinge falls away.')],
 W('Found a guard hostel','Mael writes a duty roster for the beds.'),F('Turn the cells into guest rooms','The former prisoner takes the first key.'))
]

export const personal=[
 tale('pardon','An honest coward','Bram','I wore that coat when we shut the first gate. I want my brother to hear it from me. Walk with me to the Reach.',[
 watch('gate','night'),meet('Mael','Here’s the charge sheet. Bram broke ranks to pull a stranger out. They called it desertion.'),fork('Sir Fen','Face the old patrol','Call in a favour from Fen','Sir Fen',2),dark()],
 W('Return the stripes','Bram stitches the stripes inside his coat so his brother can’t see him blush.'),F('Resign together','The brothers send their badges downriver on a folded summons.')),
 tale('address','A letter for tomorrow','Kel','Come with me. My first letter was addressed to a place that didn’t exist. I think we’ve just built it.',[
 read('roots'),pay('Noll','logs',2,'I can make a post box from this. What address shall I put on it?'),meet('Hett','The missing street. I crossed it out with my own hand. Here, borrow my pen.')],
 C('Restore the street to the census','Kel finally collects nine winters of back pay.'),F('Register a floating post office','Even the houseboats have addresses now.')),
 tale('reed','The other end of the whistle','Idra','When I whistle for my old partner, something whistles back. I need you beside me when I find out what.',[
 read('lamp'),craft('fishing',2),meet('Pip','She trained the little marsh birds to carry her note. They’ve taught their chicks. Listen at sundown.'),watch('roots','night')],
 C('Teach the birds her whole song','Idra hears a second verse for the first time.'),W('Turn the call into a warning','The birds sound the alarm whenever the rot creeps north.'))
]
export const commissions={
 Watch:[
 tale('rations','The missing bowls','Sir Fen','The garrison eats for forty. I command twelve. Find where the bowls go.',[craft('cooking',2),meet('Bram','I feed the families the levy left behind. Tell Fen I stole every bite.')],
 W('Write the families onto the rolls','Fen gives each family a seat.'),F('Send the stores by skiff','Bram escorts the next shipment off the books.')),
 tale('siren','The bell that cried wolf','Bram','Three false alarms. On the fourth the watch slept through a real fire.',[read('dent'),hunt('hellhound','Coaljaw',-149,-12,2),meet('Venn','It rings when the metal cools. Bolt a strip of tin across the lip.')],
 W('Replace the striker','The watch sleeps in shifts again.'),C('Give the bell to the school','Children practise fire drills at noon.')),
 tale('oath','The unarmed watch','Mael','The new recruits have refused their weapons. Walk their route once before you judge them.',[watch('gate','night'),dark(),pay('Rune','herbs',3,'Light a trail with bitter smoke. The shades hate the smell.')],
 W('Issue lanterns instead','The new watch leads families through the dark.'),F('Disband the levy','On the river every boat now keeps a rescue line.'))
 ],
 Fleet:[
 tale('ferry','A fare in scales','Ivo','One fish a passenger, said the old rule. Yesterday a child paid with a drawing.',[craft('fishing',2),pay('Olla','fish',2,'This buys the whole bench. What should I tell the child?')],
 F('Honour the drawing','The cabin fills with paintings.'),W('Open a relief fund','A guard hands out tokens before each crossing.')),
 tale('ballast','A lighter lie','Olla','Someone is smuggling bricks of frozen tea instead of ballast. The skiff rises every mile.',[read('cups'),ice(),meet('Ansa','The ice melts by the last tollhouse. I can’t afford to declare medicine.')],
 F('Hide the tea in your wake','A sick crew wakes to a hot breakfast.'),C('Publish the recipe','Nobody has to import the tea again.')),
 tale('toll','The toll of one breath','Kel','A toll keeper asks each passenger for a secret. An empty booth knows all our names.',[read('ink'),read('tax'),meet('Hett','It’s a speaking tube. Give me one breath and I can send every secret back.')],
 F('Break the tube','No more names cross the water.'),C('Return the secrets','The booth whispers apologies for a week.'))
 ],
 Choir:[
 tale('blank','The index of snow','Siv','The names in my book melt every morning. A name spoken before breakfast might stay.',[watch('cups','dawn'),meet('Ansa','Say mine first. I can stand being forgotten. I can’t stand being last.')],
 C('Begin with Ansa','The ink thaws and stays.'),W('Begin with the sentries','The roll of the missing gives way to a roll call.')),
 tale('hush','A minute without bells','Venn','There is a sound under the bells. I need them all quiet for one minute.',[read('ice'),meet('Rook','Stop mine and the shift won’t change. I’ll need someone to split the night wood.'),craft('woodcutting',2)],
 C('Stop the bells','A hundred listeners hear the river running beneath Frostveil.'),F('Listen from below deck','The pilots learn to steer by the hum.')),
 tale('names','Names for the nameless','Hett','I have a list of six passengers and seven debts. Someone is still collecting on the last.',[read('red'),read('lid'),answer('Sir Fen','Who stood in the box when the gates were open?',['The ferryman','The marshal','The archivist'],1,'He led the lantern parade.')],
 C('Write Razz into the rolls','Hett opens a column for people made of brass.'),W('Strike the debts','Every family keeps its wages this winter.'))
 ]
}
export const secrets=[
 tale('cipher','The margins sing','Hett','The four outer leaves have the same watermark. Lay them together and the creases form a set of bars. Something small enough to live between them has written a song.',[
 answer('Venn','Put the four marks in the order a smith, a singer, a gardener and a clerk would leave them.',['Tooth, note, wick, tax','Wick, tax, tooth, note','Note, tooth, tax, wick'],0,'Begin at the casting. Finish in the ledger.'),
 watch('lid','night'),meet('Ivo','The moth ate the spaces between the words. Hold the book up. There’s a map of my old kitchen.')],
 F('Give the map to the moth','A speck of gold settles in the pantry window.'),C('Copy the holes onto vellum','The children learn to read the spaces.')),
 tale('home','A house between lines','Ivo','I’ve found the kitchen door. On the other side someone is still cooking our last supper. I’m afraid to knock.',[
 craft('cooking',2),read('ink'),meet('Rune','That smell is burnt sugar. Ivo’s mother made it for the parade. Try knocking with the ferry signal.'),watch('cost','dawn')],
 C('Keep the kitchen in the book','Each dawn a fresh recipe appears on the flyleaf.'),F('Invite the town to breakfast','Ivo turns the old ticket office into a kitchen. The first bowl is always free.'))
]
export const sideTales=[...villagers,...personal,...Object.values(commissions).flat(),...secrets]
export const tales=[...campaign,...sideTales]
export const byId=Object.fromEntries(tales.map(q=>[q.id,q]))


// Route variants are chosen once when a lead is accepted. Completing another
// story midway cannot change the meaning of a saved step or a spent offering.
export const variants={
 tooth:{
   when:(s,u)=>u.done.fare?.order==='Choir',
   reason:'The crew who signed Ivo’s register can testify. Ansa kept a copy.',
   steps:[read('dent'),meet('Ansa','They signed in hot tea. I made a rubbing of the sheet before it dried. Take it to Bram.'),
     answer('Bram','One of these names belongs to the child who stopped the count. Which mark is hers?',['A wet boot','A little hand','A feather'],1,'Check the sand beside the casting.'),
     pay('Rook','logs',2,'We can use the handprint to get the size right. I’ll cut a new tooth.')]
 },
 nursery:{
   when:s=>s.story.light==='home',
   reason:'Pip’s brother is home. He can lead you through the orchard in daylight.',
   steps:[read('roots'),meet('Pip','My brother left a shutter open. You’ll see the seventh window from the crossing.'),
     craft('woodcutting'),pay('Noll','logs',2,'A ramp up to the sill. He wants the smallest ones to see it too.'),
     read('lamp')]
 },
 trial:{
   when:(s,u)=>u.done.seven?.order==='Watch'&&u.done.tooth?.order==='Watch',
   reason:'The two guards kept the children’s depositions sealed. You can demand a hearing without a fight.',
   steps:[read('gate'),meet('Bram','We wrote down every crossing. I’ll stand by the children if they’re afraid.'),
     read('tax'),meet('Hett','The magistrate recognises both signatures. Take this warrant and open the box.'),read('lid')]
 },
 berth:{
   when:(s,u)=>u.done.nursery?.order==='Choir',
   reason:'The window tree has flowered. The last passenger wants to see it before the tide turns.',
   steps:[meet('Rook','My daughter made a ticket out of the last tooth. He’ll know what it cost.'),meet('Siv','His cup is still warm. Take it.'),pay('Miri','herbs',2,'Wrap his heart in these. The sap will keep the ticking steady.'),watch('lamp','night'),watch('cost','dawn')]
 },
 pitch:{
   when:s=>s.story.chimes===3,
   reason:'Siv’s bells are already tuned. Borrow her sounding line instead of hunting a golem.',
   steps:[read('ice'),meet('Siv','Measure from the underside of the ice. Count the rings until you hear the hollow one.'),craft('fishing',2)]
 },
 hush:{
   when:s=>s.story.kiln==='wood',
   reason:'Your wooden wheel can be stopped with a wedge.',
   steps:[craft('woodcutting'),pay('Tarn','logs',1,'That’s a good grain. I’ll fit the wedge while Rook looks away.'),watch('dent','night')]
 },
 names:{
   when:(s,u)=>u.done.rent?.order==='Choir',
   reason:'The pension ledger is now public. There is another way to prove who carried the debt.',
   steps:[meet('Rune','The widow kept all her receipts. Check the signatures by daylight.'),watch('tax','dawn'),read('lid')]
 },
 pardon:{
   when:(s,u)=>u.done.wool?.order==='Fleet',
   reason:'Bram’s brother sailed with the Free Keels. His captain can clear his name.',
   steps:[meet('Ivo','The boy left his coat on the bench. There’s a stub in the cuff.'),read('red'),meet('Olla','My nail is still through the ticket. That proves he was aboard.'),meet('Sir Fen','If that date is right, I sent the wrong man away. I owe you both a hearing.')]
 }
}

// Words spoken at the decision, after the evidence has come in. Keep these
// separate from the public resolution that can be read later in the journal.
export const testimonyLines={
 fare:'That’s the signal. Look at the back of the ticket. That’s my signature authorising a boat to sail without a count. If you show it to the town, I’ll be the first to sign again.',
 tooth:'I still have the tooth she spat into my palm. I can give my girl a gate she can break, or two people she has to trust. Which would you give yours?',
 seven:'The children want to sing for him. One asked if the man who took their names would be in the audience. Where can I promise them they’ll be safe?',
 nursery:'Put your ear to the bark. The light keeps saying “home.” I can’t tell if it means the roots under our feet or the river they came down.',
 trial:'This is the order I carried. The little boats on that lid are the years it cost him. If I testify first, the court may never get round to the king.',
 berth:'He’s tapping the signal, Sage. I can hear it through my gloves. The steamer leaves at dawn. The bell tower needs a keeper. I wish we could ask him.',
 hammer:'I struck the bell straight, once. She sailed right past her own wedding. I’ve until the next tide to put it right.',
 keel:'The widows bought these nails with their rings. The patrol needs hulls. Whose names do I hammer into the copper?',
 wool:'He still tucks his hands up inside the sleeves. He wants to be useful. I want him somewhere I can’t hear him being brave.',
 china:'The kettle’s boiling. Kel has gone on ahead. Do I set a flower in that cup or pour a seventh tea?',
 pitch:'Hear the ice popping? A full alarm will cost the cutters a month’s wages. A low note will carry, if they remember the tune.',
 post:'There’s a word here in my own handwriting. Could you sit with me while I read the rest?',
 graft:'Their mothers planted it together. Now the two sons stand on either side of the trunk and ask me which half is theirs.',
 shutter:'He came back in the dark, grinning, with a boatful of cubs. I’ve enough glass to light one route tonight.',
 tracks:'I’ve washed the prints off. If I mark this grove on a patrol chart, every watchman from here to the Reach will know where they nest.',
 rent:'She left the candles on my desk. “Keep your light,” she said. “I’d like to eat.” I have a seal and a blank order.',
 wax:'One pear, warm as a pocket. The sentries are waiting on the steps with a knife and seven little plates.',
 bars:'He’s brought his own pillow. He’s also brought four friends. What do I put in the book under “reason for admission”?',
 pardon:'My brother put the coat on the rail between us. He says he’ll follow me one more time. Where do we go from here?',
 address:'I’ve put my name on the envelope. Now I need a place to send it where someone will know to look for me.',
 reed:'Listen to the high note. That’s how she used to call me in for supper. I’ve almost forgotten what it felt like to run towards that sound.',
 rations:'Those empty bowls have names on them. Some are my own officers’ children. Make me say it aloud, or give me a boat.',
 siren:'The bell is sound. The hands that ring it are tired. We can fix the striker by dusk, or start teaching the children now.',
 oath:'I put a lantern in each recruit’s hand. For the first time they looked like the people we sent them out to find.',
 ferry:'I’ve counted the scales on her drawing. She’s drawn exactly the right number. Will the next skipper take it too?',
 ballast:'I can smell the tea through the planks. Ansa is waiting with a feverish boy on the quay. One tollhouse left.',
 toll:'I can hear my own voice in there. I was eight. I told it I was frightened of a dog that’s been dead for years.',
 blank:'Ansa brought my breakfast. She’s waiting outside to hear which name stays when the sun reaches the page.',
 hush:'The bell ropes are in my hands. If I let go now the whole valley gets one minute to hear what’s underneath.',
 names:'Razz. Look how little space that takes. The same four letters can put a person on the roll or cancel six debts.',
 cipher:'The moth keeps trying to fly through the little window. I can make a copy, but I’ll have to close the book.',
 home:'She answered. She asked how many places to set. For once in my life I don’t want to give her a number.'
}
export const confidences={
 fare:['Why use your own name?', 'The river took my father. For years they called him “one missing”. I wanted the next empty seat to have a name somebody could shout from the bank.'],
 tooth:['What did your daughter ask you to do?', 'She asked me to teach her to make a key. I taught her to file brass instead. I thought I was being clever.'],
 seven:['What did the seventh voice sound like?', 'It caught on the word six. Like a child trying to make a good day last.'],
 nursery:['Did you know the one in the box?', 'Once I let a firefly in through the keyhole. For the rest of the night the box hummed.'],
 trial:['Why keep the medal?', 'There’s a child’s fingerprint on the back. She touched it when the brass was still soft. I wanted one witness I couldn’t talk over.'],
 berth:['What would you do with a return ticket?', 'I’d tear it in two. He could keep one half. I’d keep the other so he’d know somebody was waiting.'],
 pardon:['Are you afraid he’ll leave?', 'I’m afraid he’ll stay because I told him to.'],
 address:['Who sent the first letter?', 'I did. I had to know if anyone came looking for a boy with no address.'],
 reed:['What was her name?', 'Ada. There. Two notes. You could whistle it all the way across the marsh.']
}

// Local promises outlast changes of district leadership. Both resolutions
// have a concrete benefit, available from that witness each game day.
export const provisions={
 home:[['Copy a family recipe','herbs',3],['Have breakfast at the ticket office','meals',1]],
 rent:[['Collect the clerk’s restitution','meals',2],['Draw a watch lamp','ward',1]],
 bars:[['Restock at the hostel','ward',1],['Share the guests’ supper','meals',2]],
 keel:[['Collect a patrol ward','ward',1],['Collect a boatwright’s offcuts','logs',3]],
 china:[['Gather the memorial flowers','herbs',3],['Collect the runner’s lunch','meals',1]],
 graft:[['Gather from the family tree','herbs',3],['Empty the seed boat nets','fish',2]],
 rations:[['Join the mess table','meals',1],['Collect a shipment','fish',2]],
 wax:[['Join the pear harvest','meals',1],['Light a votive','ward',1]]
}
