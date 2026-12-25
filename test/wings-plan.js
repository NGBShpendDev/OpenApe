// Shot lengths in seconds. Each pass starts in a clean save.
export const acts={
 fire:{starfall:3.5,eyes:2.5,lift:4.5,saffron:2.5,copper:2,sovereign:4.5,
       'staff-fire':3,'magic-fire':3,'elements-fire':3,'warden-fire':3,'sky-fire':3},
 ice:{salt:2.5,glass:3,ridge:5,tempest:4.5,
      'magic-ice':3,'sky-ice':3,'staff-ice':3,'elements-ice':3,'warden-ice':3,plunge:4.5},
 dark:{moss:2.5,fern:2.5,gloam:3,night:4,hollow:4,
       'elements-dark':3,'staff-dark':3,'warden-dark':3,'magic-dark':3,'sky-dark':3,coda:8}
}
export const shores={starfall:0,glass:1,salt:2,saffron:3,moss:4,copper:5,gloam:6,fern:7}
export const flights=['lift','ridge','plunge','night','coda']
export const confrontations={sovereign:1,tempest:2,hollow:4}
export const targets={
 'staff-fire':[0,19],'magic-fire':[1,18],'elements-fire':[3,18],'warden-fire':[0,19],'sky-fire':[1,18],
 'magic-ice':[2,19],'sky-ice':[0,18],'staff-ice':[1,18],'elements-ice':[3,19],'warden-ice':[2,19],
 'elements-dark':[3,18],'staff-dark':[0,19],'warden-dark':[1,18],'magic-dark':[2,18],'sky-dark':[4,19]
}
