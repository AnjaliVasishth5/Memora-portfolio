// Colors.js

export const themes = {
  mutedPlumGold: {
    name: 'Muted Plum + Gold',
    primary: 'rgb(114, 53, 99)',       // #723563
    accent: 'rgb(230, 190, 138)',      // #E6BE8A
    background: 'rgb(250, 247, 245)',  // #FAF7F5
    surface: 'rgb(240, 228, 223)',     // #F0E4DF
    textDark: 'rgb(58, 44, 50)',       // #3A2C32
    border: 'rgb(216, 193, 177)',   
     gradient: ['#723563', '#E6BE8A'],   // #D8C1B1
  },

  slateMist: {
    name: 'Slate + Mist',
    primary: 'rgb(65, 123, 189)',      // #417BBD
    accent: 'rgb(250, 240, 230)',      // #FAF0E6
    background: 'rgb(240, 247, 252)',  // #F0F7FC
    surface: 'rgb(210, 230, 246)',     // #D2E6F6
    textDark: 'rgb(32, 58, 83)',       // #203A53
    border: 'rgb(150, 195, 230)',  
     gradient: ['#417BBD', '#96C3E6'],    // #96C3E6
  },

  midnightLinen: {
    name: 'Midnight + Linen',
    primary: 'rgb(91, 43, 79)',        // #5B2B4F
    accent: 'rgb(250, 240, 230)',      // #FAF0E6
    background: 'rgb(253, 251, 250)',  // #FDFBFA
    surface: 'rgb(232, 226, 221)',     // #E8E2DD
    textDark: 'rgb(30, 19, 32)',       // #1E1320
    border: 'rgb(211, 204, 197)',      // #D3CCC5
    gradient: ['#5B2B4F', '#D3CCC5'],
  },

  deepSea: {
    name: 'Deep Sea',
    primary: 'rgb(15, 76, 92)',        // #0F4C5C
    accent: 'rgb(249, 249, 249)',      // #F9F9F9
    background: 'rgb(234, 246, 248)',  // #eaf6f8
    surface: 'rgb(255, 255, 255)',     // #ffffff
    textDark: 'rgb(10, 42, 48)',       // #0a2a30
    textFaint: 'rgb(90, 122, 133)',    // #5a7a85
    border: 'rgb(205, 223, 227)',      // #cddfe3
    gradient: ['#0F4C5C', '#5A7A85'],
  },
};
export const AvatarColorsByTheme = {
  deepSea: {
  seeker: '#168dab', // bright cyan-teal pop, lighter than Both
  teller: '#448394', // softer seafoam-green contrast
  both:   'rgb(15, 76, 92)', // unchanged deep teal
}
,
mutedPlumGold: {
  seeker: '#a12f88',  // a touch brighter & warmer than before
  teller: '#d971bf',  // lighter than seeker but still rich
  both:   'rgb(114, 53, 99)',   // unchanged
},
 slateMist: {
  seeker: '#6db1ed', // deeper muted blue, mid-step between Both and darker tones
  teller: '#8cb4d1', // lighter sky-toned blue for clear separation
  both:   'rgb(65, 123, 189)', // unchanged medium blue
}
,
midnightLinen: {
  seeker: '#963f85', // medium plum-magenta, brighter than Both
  teller: '#cf76b7', // light vibrant pink-lavender, still rich
  both:   'rgb(91, 43, 79)', // unchanged deep plum
}
,
};

