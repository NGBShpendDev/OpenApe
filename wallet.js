// The persisted gold field remains the single balance for old saves and menus.
export const marks=n=>Number(n).toLocaleString('en-US')+' Mudmark'+(n===1?'':'s')
export const income=Object.freeze({
 crown:120,ash:70,ice:70,wild:70,night:150
})
export function wallet(save){
 if(!Number.isSafeInteger(save.gold)||save.gold<0)save.gold=0
 return save.purse??={earned:0,spent:0,entries:[]}
}
export function transact(save,amount,source){
 const book=wallet(save),balance=save.gold+amount
 if(!Number.isSafeInteger(amount)||!amount||!Number.isSafeInteger(balance)||balance<0)return false
 save.gold=balance
 book[amount>0?'earned':'spent']+=Math.abs(amount)
 book.entries.unshift({amount,source,balance})
 book.entries.length=Math.min(16,book.entries.length)
 return true
}
