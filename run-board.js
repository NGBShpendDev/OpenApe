// One small score plate for survival runs and races.
export function createBoard(id){
  let node,last=''
  return {
    show(title,value,note=''){
      const key=title+'|'+value+'|'+note
      if(key===last)return
      last=key
      if(!node){
        node=document.createElement('section');node.id=id;node.className='runBoard'
        node.innerHTML='<small></small><strong></strong><span></span>'
        document.getElementById('overlay').append(node)
      }
      node.hidden=false
      node.children[0].textContent=title;node.children[1].textContent=value;node.children[2].textContent=note
    },
    hide(){last='';if(node)node.hidden=true}
  }
}
