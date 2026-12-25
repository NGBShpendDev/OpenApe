// Each memory is reconstructed from the campaign flags, even on older slots.
// A beat names its speaker, framing, performance, and optional action on advance.
export const speakers={sage:'Princess Sage',hero:'You',razz:'Razz'}
const sage=(text,shot='sage',motion='idle',action)=>({who:'sage',text,shot,motion,action})
const hero=(text,shot='hero',motion='idle',action)=>({who:'hero',text,shot,motion,action})
const razz=(text,shot='giant',motion='taunt',action)=>({who:'razz',text,shot,motion,action})
export function memories(save){
 const seals=save.seals||0,bosses=save.bosses||0,s=save.story||{}
 const chapters=[]
 const add=(id,title,place,z,...lines)=>{
  lines.forEach((line,i)=>{
   const alternate=id==='home'&&i<2&&s.ending!=='share'
   line.cue=id+(i+1)+(alternate?'b':'')
  })
  chapters.push({id,title,place,z,lines})
 }
 add('mire','A voice in the reeds','Lantern Mire',10,
  sage('Oh, good. You can see me. I’ve spent an hour giving orders to a very polite frog.','pair','greet'),
  hero('You’re coming through the bell. Where are you?'),
  razz('Testing, testing! Give it up for Princess Sage, live from her locked room in the belfry!'),
  sage('Razz used to lead our lantern parade. Now he’s wired every bell to his chest. Even this one.'),
  hero('Then he can hear me coming.','pair'),
  sage('Find the Rootbound and Mother Silt. Break their seals and I can cut his shield. Meet me at the northern throne.','sage','bless'))
 if(seals&3)add('signal','One bell answers','Lantern Mire',10,
  sage('I got the clapper loose. Two quick taps and a long one. That’s how we called the last ferry.','pair','reach','Tap it back'),
  hero('Like this?','signal','reach'),
  razz('I know that sound. You made me hold the whole parade for one little boat.','giant','plead'),
  sage('You held it because you wanted the kids on the boat to see you light the sky.','sage','bow'))
 if((seals&3)===3)add('shield','The broken lock','Crown Clubhouse',-50,
  sage('Both seals gone. Give me your hand. You’re about to feel a little sting.','pair','reach','Take her hand'),
  hero('You call that little?','signal','reach'),
  razz('Front row for the hero! Watch the floor, hot feet. I’ve been working on my footwork.'),
  sage('Jump his shockwave. When he changes tempo, I’ll ring the bell to patch you up.','sage','bless'))
 if(seals&4)add('rescue','The open door','Crown Clubhouse',-64,
  sage('His armor’s down, but the lock is still drawing power. Remember the ferry?','cage','reach','Strike the ferry signal'),
  hero('Two quick taps. One long one. Come on, Sage!','break','reach','Pull her free'),
  sage('You’re warm. I’d forgotten what it felt like to touch someone.','join','reach'),
  hero('I thought I’d lost you when the bells went quiet.'),
  sage('I had a whole royal speech ready. I think I’d rather stay here a minute.','sage','bow'),
  sage('Wait. There’s another heartbeat under the stone. Take the crown. I’ll follow the sound.','pair','bless'))
 if(save.crowned)add('crown','A second heartbeat','The northern throne',-67,
  sage('Kneeling’s optional. By the four bells, I name you King of Mudtopia.','pair','bless'),
  hero('First royal decree. Nobody locks the belfry.'),
  razz('You liked the spare body? Wait till you see what I built around old Mordane’s sun.'),
  sage('Eclipse Reach. We need the three embers to get at his core. Rook, Siv and Pip can help.','sage','greet'))
 if(save.crowned&&(bosses&7)===7)add('parade','The last parade','Eclipse Reach',-294,
  razz('Three embers! A crowned challenger! And for my grand finale… a sun that never sets!','giant'),
  hero('Razz. When did you last see the river at night?'),
  razz('Every year, when the last light went out, they shut me in a box. I could hear the river through the lid.','confess','plead'),
  sage('I used to sit on that box and read you stories. I thought you were asleep.','sage','bow'),
  razz('You stopped halfway through the one about the sea. I waited eleven months for the end.','confess','plead'),
  hero('We’re taking you home. The box stays empty.','pair'),
  razz('Then come and get me, Your Majesty!','giant','special'),
  sage('The third strike is Last Eclipse. Dodge it and I’ll hold his core open. You catch his heart.','stand','bless','Face Razz'))
 if(bosses&8)add('heart','After the music','Eclipse Reach',-294,
  razz('Sage? The lights are going out.','fall','death','Catch his heart'),
  hero('I’ve got you, big guy.','catch','reach'),
  sage('Listen. Two taps and a long one. He’s calling the ferry.','cradle','reach','Pass the heart to Sage'),
  hero('Think he’d like to hear the end of that story?','pass','reach'),
  sage('The little boat makes it to the sea. And this time he gets to see it.','sage','bow'),
  sage('Bring the three village voices to the altar. We still have to decide who keeps the sun.','pair'))
 if(s.ending){
  const share=s.ending==='share'
  add('home',share?'A thousand windows':'The first petition','Lantern Mire',10,
   sage(share?'The children made the sun come up three times before breakfast. You’ve given them ideas.':'You bound the sun to your crown. I’d like to petition for one hour of light.','pair','greet'),
   hero(share?'And how’s our patient?':'What will you do with it?'),
   sage('There’s a little brass heart on my workbench. I promised him a trip to the sea.','sage','reach'),
   hero('Better save three seats on that ferry.','signal','reach'))
 }
 return chapters
}
