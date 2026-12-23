"""Campaign key visual for each of the 89 invented projects (index = project id).

Each tile is a full-frame campaign visual for an invented brand: product-in-scene photographs, packshots, 3D characters
and renders, flat illustration, posters with big type, website / social / app mock-ups and devices in a scene. The mix,
brightness and saturation follow the reference grid; the tiles that sit where the check rows look (slots 0-16, 20-27,
47-50) take the same ROLE as the reference tile in that slot (e.g. "product on grass", "type behind a product on cyan",
"chrome object on black") with our own subject. All type is set in code (make_assets.py); the model never draws text.

cv = colour-layout canvas the render starts from: (top, bottom, [(x, y, r, colour), ...]) in 0..1 units; it is blurred and
kept by the strength < 1 start, so each tile gets the palette asked for instead of SDXL's grey default.
"""

PHOTO = ', professional advertising photograph, highly detailed, sharp focus, rich vivid colours'
RENDER = ', 3d render, octane render, glossy materials, soft studio lighting, highly detailed, vivid colours'
CHAR = ', cute stylized 3d character, pixar style 3d render, soft lighting, highly detailed, vivid colours'
ILLUS = ', flat vector illustration, bold graphic shapes, clean lines, editorial illustration, vivid limited palette'
PACK = ', professional product photography, studio lighting, highly detailed, sharp focus, vivid colours'
NEG = ('text, letters, words, typography, writing, watermark, logo, brand name, label, signature, caption, frame, border, '
       'blurry, lowres, jpeg artifacts, deformed, ugly, dull, muted colours, grey, washed out')
NEG_PEOPLE = ', deformed face, distorted face, extra fingers, mutated hands, bad anatomy, extra limbs'
NEG_PHOTO = ', illustration, cartoon, painting, drawing'
NEG_ILLUS = ', photo, photograph, realistic, 3d render, noise'


def C(look, prompt, cv, **kw):
    return dict(look=look, prompt=prompt, cv=cv, **kw)


# looks: photo, pack, render, char, illus, poster (render + code type), web, social, app, device (two-stage)
CONCEPTS = [
    # 0  ref slot: product lying on grass with confetti
    C('photo', 'overhead photograph of a glossy black perfume bottle with a gold cap lying on vivid green lawn grass, scattered pink and yellow flower petals and colourful paper confetti, hard sunlight, crisp shadows' + PHOTO,
      ('#2f8a2a', '#3c9a30', [(.55, .5, .22, '#151515'), (.2, .25, .08, '#f2c230'), (.8, .8, .08, '#e8508a')])),
    # 1  ref slot: poster, product in front of big white type on cyan
    C('poster', 'studio photograph of a small planet globe made of folded white origami paper with a paper ring around it, floating in the centre, bright cyan background, soft shadow' + PACK,
      ('#2cc4d8', '#36cfe0', [(.5, .5, .2, '#f2f2f2')]), s=.9,
      type=dict(t='PAPER\nPLANETS', st='behind', f='helvcb', c='#ffffff')),
    # 2  ref slot: 3D character in a stylised forest
    C('char', 'a small round yellow robot with big glowing eyes and a flower antenna standing in a stylized cartoon forest with tall orange tree trunks, teal sky and green ferns' + CHAR,
      ('#2aa6a0', '#2e7d4a', [(.15, .5, .12, '#d0682a'), (.85, .5, .12, '#d0682a'), (.5, .6, .14, '#f2cf2c')])),
    # 3  ref slot: products floating in a blue sky with clouds
    C('photo', 'colourful notebooks and pencils flying through a bright blue sky among big fluffy white clouds, surreal advertising image, sunny' + PHOTO,
      ('#2b7fe0', '#7fb8f0', [(.3, .85, .25, '#ffffff'), (.8, .9, .2, '#f4f4f4'), (.5, .45, .12, '#f07a3a')])),
    # 4  ref slot: social post card over floating ingredients on cream
    C('social1', 'high speed photograph of fresh lemon slices, mint leaves, red chilli peppers and ginger roots floating in the air on a pale cream yellow background, soft light' + PHOTO,
      ('#f6edc4', '#f2e2a8', [(.15, .2, .08, '#e8c32a'), (.85, .8, .08, '#d83a2a'), (.2, .8, .07, '#4aa04a')]),
      ui=dict(img='c04', head='Glass House Tour', kick='atlas.rail', acc='#1d6b4f')),
    # 5
    C('illus', 'quirky retro weather machine with brass dials, a funnel puffing clouds and a rainbow, raindrops and sun' + ILLUS + ', tomato red, sky blue and cream',
      ('#f4ead8', '#8cc4ec', [(.5, .5, .2, '#e0452e')]), neg=NEG_ILLUS),
    # 6  ref slot: navy and gold graphic poster with script type
    C('poster', 'a single wide sweeping gold metallic paint brush stroke diagonally across a deep navy blue background, thick glossy paint texture, abstract' + RENDER,
      ('#0f1d4a', '#0c1838', [(.25, .7, .18, '#c9a04a'), (.75, .3, .18, '#d8b25a')]), s=.88,
      type=dict(t='Echo Chamber', st='script', c='#ffffff', kick='#LISTEN CLOSER')),
    # 7  ref slot: laptop on a leather sofa, bold red website on screen
    C('device', 'photograph of an open silver laptop with a dark keyboard and a trackpad on a tan leather sofa with a patterned cushion, warm daylight, cosy living room' + PHOTO,
      ('#8a4a24', '#6a3418', [(.8, .3, .2, '#c9935a')]),
      ui=dict(dev='laptop', site=dict(bg='#ff3b2f', fg='#ffffff', head='THE QUIET\nLAB', img='c07', lay='split', brand='Quarry'),
              scrub=[(468, 584, 548, 606)])),  # the render put pseudo-lettering on the bezel: wiped (row-wise fill)
    # 8  ref slot: flat illustration of a person, orange ground, blue shirt
    C('illus', 'a smiling woman with curly hair and round glasses wearing a bright blue shirt, sitting at a table holding a small glowing planet, stars around, bright orange and yellow background' + ILLUS,
      ('#f6a21a', '#f08a10', [(.5, .55, .18, '#2a5ad8')]), neg=NEG_ILLUS + NEG_PEOPLE),
    # 9  ref slot: dramatic orange fire on black
    C('photo', 'dramatic macro photograph of glowing orange salt crystals and crackling sparks and embers against a pitch black background, fire light, high contrast' + PHOTO,
      ('#120604', '#1a0804', [(.5, .55, .25, '#e2581a'), (.3, .3, .1, '#f0902a'), (.7, .75, .1, '#c03a10')]), hue='#b01a06'),
    # 10 ref slot: tech packshot on white with stamp doodles
    C('pack', 'a pastel mint wireless speaker, a white earbuds case and a smartwatch with a black round face arranged together on a pure white background, soft shadows, minimal' + PACK,
      ('#f4f4f2', '#ececea', [(.5, .55, .2, '#b8e0d2'), (.7, .45, .08, '#222222')]), s=.9, doodle=dict(c1='#e23b3b', c2='#2f5fd8', words=['LATE', 'TRAIN', 'HOME'])),
    # 11
    C('render', 'soft inflatable glossy red robot arm holding a small white sphere, dark crimson background' + RENDER,
      ('#4a0a10', '#2a0408', [(.5, .5, .25, '#d0202a')])),
    # 12
    C('photo', 'glowing pink and orange neon tube sculptures shaped like an apple, a pear and cherries hanging in front of a pale sky blue wall, bright studio' + PHOTO,
      ('#bfe0f4', '#a8d2ee', [(.35, .45, .12, '#ff4f9a'), (.65, .55, .12, '#ff8a2a')])),
    # 13
    C('photo', 'a vintage portable radio standing on wet sand at the beach at dusk, deep red sunset sky reflected in the shallow water, cinematic, moody' + PHOTO,
      ('#8a1a1a', '#2a0a10', [(.5, .35, .2, '#e8502a'), (.5, .7, .1, '#d8c8a0')])),
    # 14
    C('photo', 'overhead photograph of a long dinner table at night with candles, colourful plates of food, wine glasses and flowers, warm candle light, dark moody' + PHOTO,
      ('#2a1408', '#1a0c06', [(.5, .5, .3, '#b0602a'), (.3, .3, .06, '#f0c050')])),
    # 15 ref slot: hot pink website mock-up with a photo strip
    C('web', 'a tiny toy dinosaur figurine on a bright pink background, macro photograph, playful' + PHOTO,
      ('#ff5fa8', '#ff4f98', [(.5, .55, .2, '#38c070')]), asp=1.36,
      ui=dict(bg='#ff4fa0', fg='#1a1aa0', head='SMALL GIANTS', imgs=['t15', 'c15a', 'c15b', 'c15c'], lay='strip', brand='Northwind', acc='#ffe23a')),
    # 16
    C('poster', 'copper coloured sky over an empty desert highway with a vintage orange car driving towards the horizon, golden hour, cinematic wide' + PHOTO,
      ('#d0702a', '#6a3418', [(.5, .3, .3, '#f0a050'), (.5, .7, .08, '#e0502a')]),
      type=dict(t='COPPER\nSKY', st='stack', f='futcx', c='#ffffff', pos='top', kick='NOW SHOWING')),
    # 17
    C('photo', 'a sunny creative studio interior with colourful paint pots, canvases, plants and a big window, wide angle, bright and airy' + PHOTO,
      ('#f2ece0', '#d8c8a8', [(.3, .4, .12, '#f04a3a'), (.7, .6, .12, '#2a8ad8'), (.5, .8, .1, '#f2c22a')])),
    # 18
    C('render', 'glossy pink and red dice and casino chips tumbling in mid air on a deep magenta background, motion' + RENDER,
      ('#a0105a', '#700840', [(.5, .5, .2, '#ff3a6a'), (.3, .3, .08, '#ffffff')])),
    # 19
    C('poster', 'lush tropical monstera leaf jungle with a bright green parrot, dense foliage, dappled sunlight' + PHOTO,
      ('#1a6a2a', '#0e4a1c', [(.6, .55, .12, '#5ad04a'), (.3, .3, .2, '#2a9a3a')]),
      type=dict(t='SECOND\nNATURE', st='stack', f='helvcb', c='#ffffff', pos='top')),
    # 20
    C('render', 'a tiny floating island inside a glass snow globe with a little house and trees, isometric diorama, purple and teal colours' + RENDER,
      ('#5a2aa0', '#3a1a70', [(.5, .55, .22, '#2ac0b0')])),
    # 21 ref slot (bottom row): fashion photo on teal
    C('photo', 'fashion photograph of a model wearing a sculptural white origami paper dress, seen from behind, solid teal background, studio flash, editorial' + PHOTO,
      ('#14898a', '#0e7272', [(.5, .55, .2, '#f4f4f4')]), neg=NEG_PHOTO + NEG_PEOPLE),
    # 22
    C('char', 'a small fluffy brown owl wearing a tiny miner headlamp with a glowing light beam, perched on a branch, dark night background' + CHAR,
      ('#2a1a10', '#140c08', [(.5, .55, .2, '#8a5a30'), (.7, .3, .1, '#f0d070')])),
    # 23
    C('photo', 'a retro cobalt blue portable speaker with chunky knobs on a sunny balcony table with blue and white patterned tiles, potted pink flowers and lemons, mediterranean sea view behind, summer light' + PHOTO,
      ('#3a7ae0', '#1840b0', [(.5, .6, .2, '#2a5ae0'), (.25, .45, .08, '#ff7aa0'), (.75, .5, .06, '#f8d030')])),
    # 24 ref slot: packaging packshot on black
    C('pack', 'three plain matte foil tea pouches without any print, in teal, white and orange, standing upright with loose tea leaves and dried orange peel scattered, black background, dramatic studio light' + PACK,
      ('#0c0c0c', '#101010', [(.35, .5, .12, '#2a9a8a'), (.5, .5, .12, '#eeeeee'), (.65, .5, .12, '#f08a3a')])),
    # 25 ref slot: 3D metal type on red (this is the project the click opens)
    C('poster', 'red molten lava glow with drifting smoke and flying sparks, deep red and orange, dark vignette, cinematic background' + PHOTO,
      ('#6a0606', '#3a0204', [(.5, .55, .3, '#d0240e'), (.3, .7, .1, '#f06a1a')]), hue='#c40010',
      type=dict(t='THE MAP\nROOM', st='extrude', f='helvcb', c='#f4f0ea')),
    # 26 ref slot: warm red photograph with script type
    C('poster', 'close-up of dark roasted coffee beans pouring and splashing, warm terracotta red light, high speed photography' + PHOTO,
      ('#8a2a14', '#5a160a', [(.5, .5, .3, '#c0502a')]),
      type=dict(t='Fresh Ground', st='script', c='#ffffff', kick='ROASTED DAILY')),
    # 27
    C('photo', 'aerial drone photograph of a small tropical island with turquoise water, white sand and a single palm tree, vivid' + PHOTO,
      ('#1ab0c8', '#0a80a8', [(.5, .5, .12, '#f4e8c0')])),
    # 28
    C('illus', 'colourful kites flying over green rolling hills under a bright blue sky, playful' + ILLUS,
      ('#3a9ae8', '#4ab04a', [(.3, .3, .06, '#ff4a4a'), (.7, .25, .06, '#ffd02a')]), neg=NEG_ILLUS),
    # 29
    C('render', 'isometric cosy room corner with a yellow armchair, a floor lamp, plants and a sleeping cat, pastel colours' + RENDER,
      ('#f6d870', '#f0c060', [(.5, .55, .2, '#f0a030'), (.3, .4, .1, '#5ab06a')])),
    # 30
    C('social3', 'top view of feet in colourful sneakers on a painted basketball court' + PHOTO,
      ('#7a3ae0', '#f07a2a', [(.5, .5, .2, '#2ac0a0')]),
      ui=dict(g1='#c8f04a', g2='#2ab060', imgs=['t30', 'c30a', 'c30b'], caps=['COMMON GROUND', 'JOIN US', 'THIS SATURDAY'], acc='#1a3a1a')),
    # 31
    C('photo', 'night market stalls with glowing paper lanterns and colourful fruit under a big full moon, blue hour, cinematic' + PHOTO,
      ('#14204a', '#0c1430', [(.5, .7, .25, '#e08a2a'), (.7, .2, .06, '#f4f0d0')])),
    # 32
    C('poster', 'abstract composition of glossy colourful geometric shapes, a pink cube, a yellow sphere and a blue cylinder floating on a bright violet background' + RENDER,
      ('#7a3ae0', '#6a2ad0', [(.3, .6, .1, '#ff6ab0'), (.7, .4, .1, '#ffd02a'), (.5, .75, .08, '#2a8aff')]),
      type=dict(t='SHAPE\nSHIFTERS', st='outline', f='helvcb', c='#ffffff')),
    # 33
    C('app', 'a plum velvet armchair in a dark moody room with a cocktail glass on a side table, cinematic light' + PHOTO,
      ('#3a1030', '#24081e', [(.5, .55, .2, '#8a2a6a')]),
      ui=dict(bg1='#4a0e3a', bg2='#a02a6a', head='Velvet Hour', acc='#ffb0d8')),
    # 34
    C('poster', 'view from an airplane window seat of fluffy pink sunset clouds, the curved window frame visible, dreamy' + PHOTO,
      ('#f0a0b0', '#8a6ab0', [(.5, .5, .25, '#ffd0c0')]),
      type=dict(t='WINDOW\nSEAT', st='corner', f='futcx', c='#ffffff', kick='BOARDING NOW')),
    # 35
    C('render', 'an endless maze of mirrors reflecting a neon green light, dark, glossy reflections' + RENDER,
      ('#04140c', '#020a06', [(.5, .5, .25, '#2af07a')])),
    # 36
    C('photo', 'silhouettes of friends jumping on a beach at golden hour, sun flare, warm orange sky, back-lit, joyful' + PHOTO,
      ('#f0902a', '#b04a14', [(.5, .4, .2, '#ffd070')]), neg=NEG_PHOTO + NEG_PEOPLE),
    # 37
    C('illus', 'isometric cutaway building with many tiny colourful rooms and little people doing different things, detailed' + ILLUS + ', warm orange and teal',
      ('#f08a4a', '#1a8a8a', [(.5, .5, .25, '#f4d0a0')]), neg=NEG_ILLUS),
    # 38
    C('char', 'a little green sprout creature with leaf ears growing out of a terracotta pot, smiling, sunny pastel peach background' + CHAR,
      ('#ffc8a8', '#f4b090', [(.5, .55, .2, '#4ab04a'), (.5, .8, .1, '#c0603a')])),
    # 39
    C('render', 'a giant melting ice cream cone with dripping pink and mint scoops on a bright yellow background' + RENDER,
      ('#ffd82a', '#f8c80a', [(.5, .45, .2, '#ff8ab8'), (.5, .7, .1, '#d89a50')])),
    # 40
    C('web', 'top view of a fan of illustrated playing cards with animals on green felt' + PHOTO,
      ('#0e5a30', '#0a4a28', [(.5, .5, .2, '#f4f0e0')]), asp=1.36,
      ui=dict(bg='#0b3d24', fg='#f4f0e0', head='WILD CARDS', imgs=['t40', 'c40a'], lay='split', brand='Moro Audio', acc='#ffcf3a')),
    # 41
    C('photo', 'abstract architecture photograph of a white building with repeating curved parallel balconies against a clear deep blue sky, graphic, minimal' + PHOTO,
      ('#1a5ad8', '#f4f4f4', [(.6, .6, .3, '#f8f8f8')])),
    # 42
    C('render', 'a whimsical flying machine made of balloons, propellers and pastel coloured parts floating among pink clouds, dreamy' + RENDER,
      ('#ffb8c8', '#ff9ab0', [(.5, .5, .2, '#8ad0f0')])),
    # 43
    C('poster', 'a runner sprinting along a mountain ridge trail above a sea of clouds at sunrise, dynamic, wide shot, sports advertising' + PHOTO,
      ('#f0a050', '#3a6ab0', [(.5, .3, .25, '#ffd080')]), neg=NEG_PHOTO + NEG_PEOPLE,
      type=dict(t='CLOUD RUN', st='stack', f='impact', c='#ffffff', pos='bottom', kick='EARLY STARTERS')),
    # 44
    C('photo', 'first light of sunrise over a misty mountain valley, layered blue and pink hills, cinematic landscape' + PHOTO,
      ('#f0a8b8', '#3a5a9a', [(.5, .35, .15, '#ffe0b0')])),
    # 45
    C('illus', 'a library with towering bookshelves, books flying through the air, loudspeakers and sound waves, playful' + ILLUS + ', bold red and blue on cream',
      ('#f4ead8', '#e03a2a', [(.5, .5, .25, '#2a4ad8')]), neg=NEG_ILLUS),
    # 46
    C('photo', 'fashion photograph of a model in an oversized mustard wool coat walking, cropped at the shoulders, plain sage green background, studio flash, editorial' + PHOTO,
      ('#9ab08a', '#8aa07a', [(.5, .55, .22, '#d8a02a')]), neg=NEG_PHOTO + NEG_PEOPLE),
    # 47
    C('photo', 'a skydiver free falling far above bright patchwork farm fields, view from above, vivid colours, sports photography' + PHOTO,
      ('#5ab04a', '#c8b040', [(.5, .5, .06, '#ff4a2a')]), neg=NEG_PHOTO + NEG_PEOPLE),
    # 48 ref slot: glass object on black
    C('pack', 'a translucent green glass sculpture of a football boot on a black background, dramatic rim lighting, reflections, studio product shot' + PACK,
      ('#050806', '#080a08', [(.5, .5, .2, '#3ad08a')]), hue='#0a8a3a'),
    # 49 ref slot: pink social collage
    C('social3', 'picnic flat lay with watermelon slices, strawberries and sandwiches on a red gingham blanket, top view' + PHOTO,
      ('#e03a3a', '#f0f0f0', [(.5, .5, .2, '#3ab04a')]),
      ui=dict(g1='#ff3fa4', g2='#ff7ad0', imgs=['t49', 'c49a', 'c49b'], caps=['PIXEL PICNIC', 'SAT 14:00', 'BRING A FRIEND'], acc='#2a2aff')),
    # 50 ref slot: chrome blob on black
    C('render', 'abstract liquid chrome splash sculpture, mirror-like metal reflections, floating on a pure black background, monochrome' + RENDER,
      ('#040404', '#060606', [(.5, .5, .2, '#b0b0b0')]), hue='#2a3a5a'),
    # 51
    C('photo', 'an old cinema with red velvet seats and a glowing projector beam through dusty air, cinematic' + PHOTO,
      ('#3a0a0a', '#5a0e10', [(.5, .3, .2, '#f0d0a0'), (.5, .75, .3, '#a01a1a')])),
    # 52
    C('render', 'concentric glossy rings in plum and hot pink, nested circles, soft shadows, abstract minimal' + RENDER,
      ('#4a1040', '#2a0828', [(.5, .5, .3, '#e03a8a')])),
    # 53
    C('pack', 'knolling flat lay of colourful bicycle parts and tools neatly arranged on a bright orange background, top view' + PACK,
      ('#f07a1a', '#e86a10', [(.3, .3, .08, '#2a5ad8'), (.7, .6, .08, '#f4f4f4')])),
    # 54
    C('photo', 'city rooftop at blue hour with glowing warm windows and a water tower, deep blue sky, cinematic' + PHOTO,
      ('#1a3a8a', '#0a1a4a', [(.5, .7, .15, '#f0a040')])),
    # 55
    C('poster', 'a single colourful striped sock hanging on a clothesline against a bright yellow wall, hard shadow, quirky' + PHOTO,
      ('#ffd21a', '#f8c40a', [(.5, .55, .12, '#e03a5a')]),
      type=dict(t='THE LOST\nSOCK', st='stack', f='helvcb', c='#141414', pos='bottom')),
    # 56
    C('illus', 'paper craft diorama of a winding trail through layered paper mountains and trees, cut paper art with depth, teal and coral colours',
      ('#1a8a8a', '#f07a6a', [(.5, .5, .2, '#f4e0c0')]), neg=NEG_ILLUS),
    # 57
    C('pack', 'colourful candy, gummy bears and lollipops exploding out of a glass jar, pink background, high speed photography' + PACK,
      ('#ff7ab8', '#ff5aa0', [(.5, .55, .2, '#ffd02a'), (.3, .3, .08, '#2ac0f0')])),
    # 58
    C('poster', 'a vintage red convertible driving along a winding coastal road with cliffs and a turquoise sea, aerial view, summer' + PHOTO,
      ('#1ab0c0', '#d0b080', [(.5, .55, .06, '#e02a2a')]),
      type=dict(t='Grand Tour', st='script', c='#ffffff', kick='SUMMER EDITION')),
    # 59
    C('photo', 'an empty swimming pool at night with glowing turquoise water and the shadow of a palm tree, cinematic' + PHOTO,
      ('#0a2a3a', '#1ab0c0', [(.5, .65, .25, '#2ae0f0')])),
    # 60
    C('photo', 'a sailboat with white sails on a deep blue open sea, aerial view, sparkling waves, bright sun' + PHOTO,
      ('#0a3a9a', '#0a2a7a', [(.5, .5, .06, '#f4f4f4')])),
    # 61
    C('char', 'a quirky little purple handyman monster with a tool belt and a wrench, standing on a bright orange background' + CHAR,
      ('#ff8a1a', '#f07a10', [(.5, .55, .2, '#8a4ae0')])),
    # 62
    C('illus', 'a giant green plant with leaves and flowers growing out of a smartphone, big sun, playful' + ILLUS + ', green and yellow',
      ('#f8e04a', '#3ab04a', [(.5, .55, .2, '#1a8a3a')]), neg=NEG_ILLUS),
    # 63
    C('photo', 'backstage at a concert, dramatic purple and red stage lights in haze, an electric guitar on a stand, cinematic' + PHOTO,
      ('#3a0a6a', '#8a0a3a', [(.5, .5, .2, '#e02a8a')])),
    # 64
    C('poster', 'a bright yellow umbrella open in a rainy grey city street, raindrops, reflections, cinematic, shallow depth of field' + PHOTO,
      ('#5a6470', '#3a4450', [(.5, .45, .15, '#ffd21a')]), hue='#d8a800',
      type=dict(t='RAIN\nCHECK', st='stack', f='helvcb', c='#ffd21a', pos='bottom', kick='FORECAST: GOOD')),
    # 65
    C('render', 'sunrise over a stylized low poly ocean with a small sailboat, gradient sky in pink and blue' + RENDER,
      ('#ff9ab8', '#2a6ad0', [(.5, .45, .1, '#ffe0a0')])),
    # 66
    C('app', 'a cup of coffee and a croissant on a white marble table, morning light, top view' + PHOTO,
      ('#e8e0d8', '#d8ccc0', [(.5, .5, .15, '#8a5a30')]),
      ui=dict(bg1='#2a4ad8', bg2='#8a3ae0', head='The Daily Loop', acc='#ffd23a')),
    # 67
    C('poster', 'a cyclist racing with speed lines, dynamic, retro sports poster style' + ILLUS + ', bold red and navy',
      ('#e03a2a', '#14204a', [(.5, .5, .2, '#f4ead8')]), neg=NEG_ILLUS + NEG_PEOPLE,
      type=dict(t='FAST\nFORWARD', st='band', f='futcx', c='#f4ead8', band='#14204a')),
    # 68
    C('pack', 'knolling flat lay of a colourful game controller, headphones, stickers and snacks neatly arranged on a lilac background, top view' + PACK,
      ('#c0a0f0', '#b090e8', [(.4, .4, .1, '#ff5a5a'), (.6, .6, .1, '#2ab0f0')])),
    # 69
    C('poster', 'a modern pastel pink house facade with a round window and a door, bright sun, graphic shadows, architecture photograph' + PHOTO,
      ('#3a8ae0', '#f0a0b8', [(.5, .65, .3, '#f8b0c0')]),
      type=dict(t='HOUSE\nRULES', st='stack', f='helvcb', c='#ffffff', pos='top')),
    # 70
    C('web', 'film still of a cinematic desert road at dusk with a vintage car, anamorphic, teal and orange' + PHOTO,
      ('#e07a3a', '#2a5a6a', [(.5, .6, .1, '#3a3a3a')]), asp=1.36,
      ui=dict(bg='#0c0c0c', fg='#ffffff', head='ROUGH CUT', imgs=['t70', 'c70a'], lay='full', brand='Cobalt', acc='#ff5a2a')),
    # 71
    C('poster', 'colourful hot air balloons floating over green fields at sunrise, bright and cheerful' + PHOTO,
      ('#7ac0f0', '#4aa04a', [(.3, .4, .08, '#ff4a4a'), (.6, .3, .08, '#ffd02a'), (.75, .5, .06, '#2a6ad8')]),
      type=dict(t='FIELD DAY', st='corner', f='impact', c='#ffffff', kick='ALL WELCOME')),
    # 72-88: the "video" cells (atlas 2), shown with slow motion in the grid shader
    C('photo', 'bioluminescent jellyfish glowing cyan and pink in the deep dark ocean, cinematic' + PHOTO, ('#02101e', '#020812', [(.5, .45, .2, '#2ae0f0'), (.5, .7, .1, '#ff5ab0')])),
    C('photo', 'underwater photograph of a swimmer diving into a turquoise pool with bubbles and sun rays, seen from below' + PHOTO, ('#1ac0d8', '#0a80b0', [(.5, .4, .12, '#f0d0b0')]), neg=NEG_PHOTO + NEG_PEOPLE),
    C('photo', 'a red sports car speeding on a highway at night with long light trails, motion blur, cinematic' + PHOTO, ('#0a0a1a', '#140a10', [(.5, .6, .15, '#e0102a'), (.5, .4, .3, '#f0a03a')]), hue='#c0001a'),
    C('photo', 'a mood board of fabric swatches, colour chips, dried flowers and photographs pinned to a cork board, top view' + PHOTO, ('#c89a6a', '#b08050', [(.3, .3, .1, '#e03a5a'), (.7, .6, .1, '#2a8ad8')])),
    C('pack', 'iced coffee in a tall glass with ice cubes and splashes on a dark navy background, high speed photography' + PACK, ('#0a1430', '#0a1028', [(.5, .55, .15, '#8a5a30')])),
    C('render', 'a futuristic desk setup with glowing monitors, a keyboard and plants, orange and teal lighting' + RENDER, ('#e07a2a', '#0a4a5a', [(.5, .5, .2, '#2ac0c0')])),
    C('photo', 'a camper van parked by a lake surrounded by pine forest, morning mist, cinematic' + PHOTO, ('#7ab0a0', '#2a4a3a', [(.5, .6, .1, '#f0f0f0')])),
    C('render', 'a snow globe with a tiny city inside and snowflakes swirling, blue and silver' + RENDER, ('#1a3a8a', '#0a1a4a', [(.5, .5, .2, '#c0d8f0')])),
    C('illus', 'layered paper cut art of a crescent moon over a city skyline, deep blue and gold, depth', ('#14205a', '#0a1440', [(.6, .3, .1, '#f0c040')]), neg=NEG_ILLUS),
    C('char', 'a little adventurer fox with a backpack and a lantern in a glowing mushroom forest' + CHAR, ('#1a2a5a', '#0a3a2a', [(.5, .55, .15, '#f07a2a'), (.3, .7, .08, '#2af0c0')])),
    C('poster', 'a cute toy rocket launching with big puffy clouds of smoke, red and cream' + RENDER, ('#f4e8d8', '#e0d0c0', [(.5, .4, .12, '#e02a2a')]),
      type=dict(t='ROCKET\nSCIENCE', st='stack', f='futcx', c='#e02a2a', pos='bottom', kick='LIFT-OFF')),
    C('photo', 'green aurora borealis over a snowy mountain and a small red cabin, night, long exposure' + PHOTO, ('#0a2a2a', '#0a1a2a', [(.5, .3, .25, '#2af08a'), (.5, .8, .1, '#e8f0f0')])),
    C('illus', 'a silver cloud with a golden lining floating over a city at dusk, purple sky' + ILLUS, ('#3a1a8a', '#6a3ab0', [(.5, .4, .2, '#d0d8e8')]), neg=NEG_ILLUS),
    C('photo', 'overhead photograph of a rustic kitchen table with fresh pasta, tomatoes, basil and flour, warm light' + PHOTO, ('#8a5a3a', '#6a4028', [(.5, .5, .2, '#e03a2a'), (.3, .3, .08, '#f4f0e0')])),
    C('photo', 'a colourful empty roller coaster loop with red track against a bright blue sky, no people, wide angle, summer' + PHOTO, ('#2a8ae8', '#5ab0f0', [(.5, .5, .2, '#ff4a2a')])),
    C('poster', 'a golden wheat field at sunset with a red tractor, cinematic wide shot' + PHOTO, ('#f0a030', '#c08020', [(.5, .65, .06, '#e02a2a')]),
      type=dict(t='OPEN\nSEASON', st='corner', f='impact', c='#ffffff', kick='HARVEST 2017')),
    C('photo', 'a colourful modern still life of fruit, flowers and a ceramic jug on a table, dramatic light, vivid' + PHOTO, ('#1a3a5a', '#e0602a', [(.5, .55, .2, '#f0c030')])),
]
assert len(CONCEPTS) == 89, len(CONCEPTS)

# extra renders used inside the mock-ups (website images, social posts, app and device screens)
CONTENT = {
    'c04': ('a modern glass house in a pine forest at golden hour, architecture photograph' + PHOTO, ('#2a4a2a', '#c08a3a', [(.5, .5, .2, '#f0c070')])),
    'c07': ('a calm minimalist laboratory with pastel equipment, round flasks and soft daylight, clean' + PHOTO, ('#f4e8e0', '#e8d0c8', [(.5, .5, .2, '#ff8a7a')])),
    'c15a': ('a miniature toy figure of a giant robot standing in a field of grass, tilt shift photograph' + PHOTO, ('#5ab04a', '#3a8a3a', [(.5, .5, .15, '#f0f0f0')])),
    'c15b': ('a small plush monster toy on a bright yellow background, studio photograph' + PACK, ('#ffd82a', '#f8c80a', [(.5, .5, .2, '#3a8ad8')])),
    'c15c': ('tiny figurines of people standing on a giant sneaker, tilt shift macro photograph' + PHOTO, ('#f0f0f0', '#d0d0d0', [(.5, .5, .2, '#ff4a4a')])),
    'c30a': ('a sunny community garden with raised vegetable beds and sunflowers' + PHOTO, ('#5ab04a', '#3a8a2a', [(.5, .3, .1, '#ffd02a')])),
    'c30b': ('a picnic blanket in a park with fruit and lemonade, top view' + PHOTO, ('#4aa04a', '#3a8a3a', [(.5, .5, .2, '#f04a4a')])),
    'c33': ('a glowing cocktail glass with a cherry on a dark plum velvet background, studio, centered' + PACK, ('#3a0a30', '#24081e', [(.5, .5, .2, '#ff4a8a')])),
    'c40a': ('a lucky green four leaf clover, glossy 3d icon on a dark green background' + RENDER, ('#0a4a28', '#08381e', [(.5, .5, .2, '#4ae07a')])),
    'c49a': ('a bunch of colourful balloons tied to a tree in a sunny park' + PHOTO, ('#7ac0f0', '#4aa04a', [(.5, .4, .2, '#ff4a9a')])),
    'c49b': ('a glossy red strawberry made of tiny cubes, voxel art 3d render on a pink background' + RENDER, ('#ff8ac0', '#ff7ab0', [(.5, .5, .2, '#e0202a')])),
    'c66': ('fresh orange juice in a glass and a bowl of berries on a bright blue table, top view' + PHOTO, ('#2a6ae0', '#2a5ad0', [(.5, .5, .2, '#ff8a2a')])),
    'c70a': ('film still of a neon diner at night with a pink sign glow and rain on the window, cinematic' + PHOTO, ('#2a0a3a', '#0a0a1a', [(.5, .5, .2, '#ff3a9a')])),
}
