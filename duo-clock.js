// Place snapshots on the room's own clock. Packets that were held up on the
// way keep their true spacing, so an ally does not stop and then jump.
export function createClock(){
 let offset=null,jitter=0
 return {
   // Returns the local moment this snapshot stands for.
   stamp(server,local){
     const measured=local-server
     if(offset===null||Math.abs(measured-offset)>1){offset=measured;jitter=0}
     // The quickest packet is the best estimate. Creep towards slower ones
     // to follow clock drift or a lasting change of route.
     else offset=measured<offset?measured:offset+Math.min(measured-offset,.0006)
     jitter=Math.max(measured-offset,jitter*.985)
     return server+offset
   },
   // Buffer two room ticks, and only as much more as the connection needs.
   get delay(){return .095+Math.min(.13,Math.max(0,jitter-.012))},
   get jitter(){return jitter},
   now:local=>offset===null?0:local-offset,
   reset(){offset=null;jitter=0}
 }
}
