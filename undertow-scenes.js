// Reuse the court's live character rigs, equipped costume and reverse shots.
// Unvoiced exchanges have a reading cadence independent of the original cues.
const sage=(text,mood,shot='sage',motion='idle')=>({who:'sage',text,mood,shot,motion})
const hero=(text,mood='ask kind',shot='hero')=>({who:'hero',text,mood,shot,motion:'idle'})
export function testimony(q,save){
 const u=save.undertow
 const lines={
 fare:()=>[
   sage('Listen to the change in that box. One coin always lands after the others.','ask warn','pair','greet'),
   hero('Ivo says he paid twice. Who sold him the second ticket?'),
   sage('I did. I was nine. I thought we could take the parade marshal to sea if I saved enough fares.','shy hurt','sage','bow'),
   hero(u.done.fare.order==='Fleet'?'His name stays between us.':'Everyone who crossed has signed beside him.','kind relief')],
 tooth:()=>[
   sage('I remember that tooth. A little girl carried it in her mouth past three guards.','warn playful','pair','greet'),
   hero('She could have swallowed it.','fear warn'),
   sage('That’s what I told her. She said I could have swallowed my crown, too.','tease hurt'),
   hero(u.done.tooth.order==='Fleet'?'Her gate will give way.':'There’s a guard on the far side now. Nobody will be left to shout alone.')],
 seven:()=>[
   sage('The children were counting the seconds between the bells. Razz was counting the children.','hurt kind','pair'),
   hero('If he rang once more, the gate would close.','ask fear'),
   sage(u.done.seven.order==='Choir'?'They sang his name. I hadn’t heard it without a curse in so long.':'I’ll keep their words safe until they want to speak.','relief hurt','sage','bow')],
 nursery:()=>[
   sage('The seeds came up in a straight line. It was a street before the river changed course.','ask relief','pair','greet'),
   hero(save.story.light==='home'?'Pip’s brother knows the way home.':save.story.light==='glade'?'Pip gave up his own light for that glade.':'Pip is still keeping a light for his brother.'),
   sage('At the end of it was a box. I sat on it and read to him. I never once asked what he could see.','shy hurt','sage','bow'),
   hero(u.done.nursery.order==='Fleet'?'There are boats in the window now.':'Come back after dark. His tree lights up first.','kind')],
 trial:()=>[
   sage('Every time the last bell failed to ring, Mordane took a memory from Razz.','fear warn','pair'),
   hero('He could forget the river, the children, even you. Why keep doing it?','ask hurt'),
   sage('He carved a boat in the lid each year. He could forget the reason and still leave himself instructions.','hurt proud','sage','reach'),
   hero(u.done.trial.order==='Watch'?'Fen told them what he did. Now we tell them what it cost.':'We have the charge in Mordane’s own hand.','rally')],
 berth:()=>[
   sage(save.story.ending==='share'?'A different dawn in every window. Which one do we sail by?':'I’m calling in that hour of light I asked you for.','playful kind','cradle','reach'),
   hero(u.done.fare.order==='Fleet'?'Ivo kept the ticket. Look in the heel of his boot.':'There’s room under all those signatures for one more.','kind relief','pass'),
   sage(u.done.berth.order==='Fleet'?'Listen. That’s the tide against the hull. He’s made it to the sea.':u.done.berth.order==='Watch'?'That’s him at the tower. He rings it early on Sundays so we can walk to the harbour.':'He’s written his own name. And a return date.','hurt relief','sage','bow'),
   hero('How does the story end?','ask playful'),
   sage('I left the last page blank. He says he’ll do that bit himself.','relief playful','pair','greet')]
 }[q.id]()
 return {id:'undertow',crowned:!!save.crowned,title:q.title,place:'The Uncounted · Bell echo',z:save.crowned?-67:10,lines}
}
