// Difficulty and the slowed moment after a perfect defence. Adventure is the
// original balance, so an older save without a choice plays as it always did.
export const difficulties={
  story:{name:'Story',note:'Take half damage, deal a third more and get longer openings.',taken:.5,dealt:1.33,pace:.85,marks:1,window:1.5},
  adventure:{name:'Adventure',note:'The original balance.',taken:1,dealt:1,pace:1,marks:1,window:1.1},
  nightmare:{name:'Nightmare',note:'Take 60% more damage from faster enemies. Defeats pay 30% more Mudmarks.',taken:1.6,dealt:.9,pace:1.2,marks:1.3,window:.85}
}
export const difficultyOf=save=>Object.hasOwn(difficulties,save.difficulty)?difficulties[save.difficulty]:difficulties.adventure
export const counterBonus=1.4
// `fixed` is true in timed trials and shared rooms, where everyone plays level.
export function createChallenge(save,fixed=()=>false){
  let until=0,spent=true
  const rules=()=>fixed()?difficulties.adventure:difficultyOf(save)
  return {
    rules,
    open(t,extra=0){until=t+rules().window+extra;spent=false},
    slowed:t=>t<until,
    // How far enemies advance in this step.
    pace:t=>(t<until?.3:1)*rules().pace,
    // The first strike of the window lands harder. Later ones are normal.
    strike(t){
      if(spent||t>=until)return 1
      spent=true;return counterBonus
    },
    reset(){until=0;spent=true}
  }
}
