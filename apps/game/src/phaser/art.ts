import type { Form } from '../../../../packages/core/src/model.ts'
export const tile = 24
type Pen = CanvasRenderingContext2D
const palette: Record<string, string> = {
  '#': '100e1c',
  w: 'fff4da',
  l: 'c8c5df',
  s: '8888ac',
  d: '504d71',
  k: '30273f',
  b: '181528',
  p: '8449d3',
  v: 'ba83ff',
  V: 'edd0ff',
  u: '49277f',
  U: '281753',
  a: 'ffb744',
  y: 'ffe77a',
  o: 'dc6028',
  r: '8e3238',
  R: 'f05348',
  m: '532839',
  t: '47eaca',
  c: '9affed',
  g: '238e96',
  G: '165265',
  B: '1a3059',
  i: '387bce',
  I: '70c3ff',
  n: '765038',
  h: 'bd7940',
  f: 'edb766',
  N: '402634',
  e: '7c9954',
  E: '3e683d',
}
const hero = `
       ##    ##
      #vv####v#
    ##lVvvppv#
   #lwwlssdp##
  #lwlssssldp#
  #wlslllslsd#
 #slwwlllllsd#
 #d###ss#####s#
 #s#wt#s#tw#sd#
 #d####s####dd#
  #dd#lsl#dd#  ##
 #ppvvvvvpppu##w#
#vlsspvvpuuld#wl#
#pllsduupusl#wl#
#ulsd#nnfnd#wls#
 #dd#ppapp#sa#
 #uu#vpuup#n#
#pp#ss# #ss##
#u#sld# #dls#
# ####   ####`
const art: Record<Form, string> = {
  pilgrim: `
       #####
     ##feeeE#
    #feeeeeeE#
   #feeeEEEEE#
   #ee######EE#
   #E#wy##yw#E#   ##
   #E########E#  #fa#
  #EEehhhhhheEE#  #n#
  #eeeefyaeeEEE#  #n#
 #feeeE#f#EEeee###n#
 #eeeE#lll#EeE#hnn#
 #hhh#lllll#hh#  #n#
  #EE#nnfnn#E#   #n#
 #eEE#hhhhn#EE#  #n#
 #eEE#nnnnn#EE#  #n#
#eEEE##nnn##EE#  #n#
 #####  ### ###  ###`,
  hero,
  sentinel: `
    ##     ##
   #ds#   #sd#
   #s#lllll#s#
    #lwwwlls#
    #wlwwlls#
    #Gtt#ttG#  ##
    #l#l#l#s# #l#
     #l#l#l#  #s#
   ##GsssGG###sd#
  #sl#ltltl#ss#d#
  #ds#sllls#sd#d#
  #sd#l#l#l#d#aa#
  #dd#nfffn##ls#
   ##GGggGG##n#
   #gG#GG#G###
   #sl#  #ls#
  #lsd#  #dsl#
  ####    ####`,
  hound: `
   ##   ##    ##
   #s# #s#   #s#
   #wllls# ##d#
  #ttlltt##wls#
 #lsl##ls#l#l#s#
 #l###wl#l#l#l##
  #ww#kslsldds#
  #G#ls#dd##sl#
    #d# ## #ld#
   #ls#   #ls#
   ###    ###`,
  crate: `
 #################
#fffffffffffffffhn#
#fhnhhhhhhhhhhnfhn#
#fhfhNNnnnnNNhfhhn#
#fnhfhNnnnnNhfhnhn#
#fnhhfhNnnNhfhNnhn#
#fnnhhfhNNhfhNnnhn#
#fnnNhhfhffhNnnnhn#
#fnnnNhhffhNnnnnhn#
#fnnnNhffhhNnnnnhn#
#fnnNhffhhfhNnnnhn#
#fnNhffhNhhfhNnnhn#
#fnhoffNNNhhfhNnhn#
#fhffnNNNNNnhhfnhn#
#ffhnhhhhhhhhnfhhn#
#hhhhhhhhhhhhhhhnn#
#nnnnnnnnnnnnnnnnN#
 #################`,
  barrel: `
   ###########
  #ffffffffhhh#
 #fhhnnnnnnnhhn#
 #hhnnhhhhhnnhn#
 #slssllssssssd#
 #ddssdsdsddddk#
 #fhnfhnhhnnhhn#
 #fhnfhnhhnnhhn#
 #fhnfhnhhnnhhn#
 #fhnfhnnhnnhhn#
 #slssllssssssd#
 #ddssdsdsddddk#
 #hhnnhnhhnnhnn#
  #nnnnnnnnnnn#
   ###########`,
  plate: `
   ##############
  #lllllsllsssssd#
 #lsddddddddddssd#
 #sdkkkkaaakkkkdd#
 #sdkkaakkkaakkdd#
 #sdkkaakkkaakkdd#
 #sdkkkkaaakkkkdd#
 #sdddddddddddddd#
 #ddddssssssddddk#
  ###############`,
  blade: `
              ##
             #w#
            #wl#
           #wls#
          #wls#
         #wls#
        #wls#
   ##  #wls#
   #f##wls#
    #a#ls#
     #ya#
    #n#fa#
   #n# ##f#
  #n#    ##
 #a#
 ##`,
  relic: `
        w
       ywy
      aywya
     aywtcya
    aywtctaya
    ywctttggy
    atcttggGa
     atggGGa
      agGGa
       aya
        a

    #########
   #fyyyyfffh#
   #nnnnnnnnn#
    #slssssd#
    #ddffddd#
    #sdhndkd#
   #sllllsssd#
  #dssdddddddk#
  #############`,
  brazier: `
        y
      aya
      ayy  a
     aywya a
    oaywwyyao
    oaywwwwao
   #ooooooooo#
  #flfaffafffl#
  #sddddddddds#
   #hndnnndnh#
    #ksssss#
     #fhfh#
     #sdsd#
     #dksd#
    #sslsds#
   #ddssssdd#
  #kkkkkkkkkk#
   ##########`,
  bucket: `
     #######
    #sslllds#
   #s#     #d#
  #s#       #d#
  #d#########d#
 #lsIIIIiiiiisd#
 #siiiIiiBBiids#
 #dssllllssssd#
 #fhnfhnhhnnhn#
 #fhnfhnhhnnhn#
 #fhnfhnhhnnhn#
  #ssssllllsd#
  #nhnhnhnnnn#
   ##########`,
  flask: `
     #####
     #hfn#
    #yfffa#
     #wls#
     #wls#
    #llkds#
   #lsssdkd#
  #lskkkkkds#
 #lwkddddkkds#
 #lwfaaaoookd#
 #lwyfaaoorkd#
 #slfaooorrkd#
  #sfaoorrkd#
   #drrrrkd#
    #######`,
  herb: `
          ##   ##
    ##   #e#  #e#
   #ee# #eE###eE#
   #Eee#eE#eeeE#
    #EeeEE##EE#
     ##EEeeE##
       #nn#
    ###fff##
   #ffyffhhh#
  #ffhhhhnnn#
  #fhhhnnnn#
  #hhnnn###
 #hnnn##
 #nn##
 ###`,
  idol: `
         v
        vVv
       vpvpv
        upu
         p
   #############
  #slwllllllslld#
 #lsssssssssssssd#
 #fhhfffffffhhhhh#
  #dkdddvdddddkk#
  #dkdsvpvsddkdk#
  #dkdsupusddkdk#
  #dkkddudddkkdk#
 #sllllslslllsssd#
 #ddddssssddddddk#
 #################`,
  tablet: `
     ########
   ##lllsllls##
  #lsssssssssdd#
  #lskkkkkkkksd#
  #lsvvvvvvpksd#
  #lskkkkkkkksd#
  #lsvvvpvvpksd#
  #lskkkkkkkksd#
  #lsvvpkkkkksd#
  #lskkkkkkkksd#
  #sddddddddddk#
 #slsslsllsssssd#
 ################`,
  ash: `
       d  s
     ssslssd
   dslwlsllsdd
  kdsdsslssdddk
 kddkddkkddkkkkk`,
  shard: `
     v
    vVv
   vVvvp
  vVvvvpu
  vvvvppu
   vvppu
    vpu
     u`,
  bones: `
 #l#    #####   #s#
 #sl#  #llwls# #ls#
   #sl##llwls#sl#
     #s#kkskk#s#
   #ls##ss#ss##sl#
 #ls#   #l#l#   #ls#
 #s#     ###     #s#`,
  pillar: '',
  oil: '',
  basin: '',
  gate: '',
  block: '',
  stairs: '',
}
export function rect(c: Pen, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
export function sprite(c: Pen, form: Form, x = 0, y = 0) {
  const data = art[form].trimEnd().split('\n').slice(1)
  c.save()
  c.translate(x, y)
  const box = (x: number, y: number, w: number, h: number, k: string) =>
    rect(c, x, y, w, h, '#' + palette[k])
  if (data.length) {
    const start = Math.floor((24 - Math.max(...data.map((r) => r.length))) / 2)
    data.forEach((row, j) =>
      [...row].forEach((k, i) => {
        if (palette[k]) box(start + i, 21 - data.length + j, 1, 1, k)
      }),
    )
  } else if (form === 'oil' || form === 'basin') {
    const water = form === 'basin'
    for (let j = 0; j < 13; j++) {
      const m = [6, 4, 2, 1, 2, 0, 1, 2, 1, 2, 4, 4, 7][j]
      box(m, 6 + j, 24 - m * 2, 1, water ? (j < 2 ? 'g' : j < 11 ? 'B' : 'G') : j < 2 ? 'n' : '#')
    }
    for (const [i, j, l] of [
      [5, 10, 6],
      [11, 9, 3],
      [14, 14, 6],
      [4, 16, 5],
      [13, 12, 4],
      [6, 13, 2],
    ])
      box(i, j, l, 1, water ? (j % 2 ? 'i' : 'I') : j % 2 ? 'n' : 'h')
  } else if (form === 'stairs') {
    box(1, 2, 22, 20, '#')
    for (let j = 0; j < 5; j++) {
      box(3 + j, 4 + j * 3, 18 - j * 2, 2, 'd')
      box(3 + j, 4 + j * 3, 18 - j * 2, 1, j < 2 ? 'l' : 's')
    }
    for (let j = 0; j < 4; j++) box(8 + j, 12 - j, 9 - 2 * j, 1, 'w')
    box(11, 12, 3, 6, 'w')
  } else if (form === 'gate') {
    box(0, 0, 24, 24, '#')
    for (let i = 2; i < 24; i += 5) {
      box(i, 1, 3, 23, 'd')
      box(i, 1, 1, 21, 's')
    }
    for (let j = 2; j < 24; j += 12) {
      box(0, j, 24, 3, 'n')
      box(0, j, 24, 1, 'f')
    }
    box(8, 8, 8, 9, '#')
    box(9, 9, 6, 7, 'a')
    box(11, 11, 2, 4, 'N')
  } else if (form === 'pillar') {
    box(2, 17, 20, 6, '#')
    box(3, 17, 18, 4, 'd')
    box(4, 17, 16, 1, 's')
    box(5, 1, 14, 16, '#')
    box(6, 1, 11, 16, 'd')
    box(7, 3, 2, 13, 's')
    box(10, 3, 1, 14, 'k')
    box(14, 3, 2, 14, 'k')
    box(3, 0, 18, 7, '#')
    box(4, 0, 16, 5, 's')
    box(4, 0, 16, 1, 'l')
    box(4, 4, 16, 2, 'd')
  } else {
    box(3, 4, 18, 17, '#')
    box(4, 5, 16, 14, 'd')
    box(4, 5, 16, 4, 's')
    box(5, 5, 13, 1, 'l')
    for (const i of [5, 17]) for (const j of [10, 16]) box(i, j, 2, 2, 's')
    box(10, 11, 4, 5, 'k')
    box(11, 11, 2, 3, 'l')
  }
  c.restore()
}
export function icon(form: Form) {
  const c = document.createElement('canvas')
  c.width = c.height = 24
  sprite(c.getContext('2d')!, form)
  return c.toDataURL()
}
