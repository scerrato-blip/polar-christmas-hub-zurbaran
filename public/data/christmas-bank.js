/* ============================================================================
 * POLAR CHRISTMAS BONUS BANK (1º ESO -> 1º BACHILLERATO)
 * - Festive Vocabulary (for Hidden Word, Hot Seat / Taboo & Polar Wheel)
 * - Seasonal Speaking Topics (for Hidden Word)
 * - Full A–Z Christmas Rosco Clues (for Pasapalabra)
 * - Christmas & Winter Culture / Idioms Trivia (for Showdown & Grinch Boss)
 * - 12 Advent Challenge Doors (Dec 13–24)
 * ============================================================================ */

export const CHRISTMAS_VOCAB = [
  // 1º ESO
  { word: 'reindeer', es: 'reno', enDef: 'A large deer with antlers that pulls Santa’s sleigh', pos: 'noun', topic: 'Christmas', course: '1ESO', unit: 0, taboo: ['Santa', 'Rudolph', 'sleigh'], isChristmas: true },
  { word: 'snowman', es: 'muñeco de nieve', enDef: 'A figure made of packed snowballs with a carrot nose', pos: 'noun', topic: 'Winter', course: '1ESO', unit: 0, taboo: ['snow', 'carrot', 'cold'], isChristmas: true },
  { word: 'chimney', es: 'chimenea', enDef: 'The pipe on a roof where Santa climbs down with presents', pos: 'noun', topic: 'Christmas', course: '1ESO', unit: 0, taboo: ['roof', 'Santa', 'smoke'], isChristmas: true },
  { word: 'stocking', es: 'calcetín navideño', enDef: 'A big sock hung by the fire for small gifts and sweets', pos: 'noun', topic: 'Christmas', course: '1ESO', unit: 0, taboo: ['sock', 'gifts', 'fireplace'], isChristmas: true },
  { word: 'sleigh', es: 'trineo', enDef: 'A vehicle on runners that glides over snow and ice', pos: 'noun', topic: 'Christmas', course: '1ESO', unit: 0, taboo: ['Santa', 'reindeer', 'snow'], isChristmas: true },
  { word: 'elf', es: 'elfo / duende', enDef: 'A tiny magical helper who builds toys in the North Pole', pos: 'noun', topic: 'Christmas', course: '1ESO', unit: 0, taboo: ['helper', 'Santa', 'toys'], isChristmas: true },
  { word: 'scarf', es: 'bufanda', enDef: 'A long strip of warm cloth worn around your neck in winter', pos: 'noun', topic: 'Winter', course: '1ESO', unit: 0, taboo: ['neck', 'cold', 'wool'], isChristmas: true },
  { word: 'candle', es: 'vela', enDef: 'A stick of wax with a wick that burns to give warm light', pos: 'noun', topic: 'Christmas', course: '1ESO', unit: 0, taboo: ['fire', 'light', 'wax'], isChristmas: true },

  // 2º ESO
  { word: 'gingerbread', es: 'pan de jengibre', enDef: 'Sweet spiced biscuit often baked in the shape of people or houses', pos: 'noun', topic: 'Christmas Food', course: '2ESO', unit: 0, taboo: ['cookie', 'house', 'sweet'], isChristmas: true },
  { word: 'fireplace', es: 'hogar / chimenea', enDef: 'The stone opening inside a living room where logs burn', pos: 'noun', topic: 'Winter Home', course: '2ESO', unit: 0, taboo: ['fire', 'warm', 'stocking'], isChristmas: true },
  { word: 'snowglobe', es: 'bola de nieve', enDef: 'A glass sphere filled with water and glitter that swirls when shaken', pos: 'noun', topic: 'Christmas', course: '2ESO', unit: 0, taboo: ['glass', 'shake', 'snow'], isChristmas: true },
  { word: 'ornament', es: 'adorno del árbol', enDef: 'A shiny glass ball or figure hung on a Christmas tree', pos: 'noun', topic: 'Christmas', course: '2ESO', unit: 0, taboo: ['tree', 'decorate', 'bauble'], isChristmas: true },
  { word: 'hot cocoa', es: 'chocolate caliente', enDef: 'A warm sweet drink made from chocolate powder and milk', pos: 'noun', topic: 'Winter Food', course: '2ESO', unit: 0, taboo: ['drink', 'chocolate', 'marshmallows'], isChristmas: true },
  { word: 'carol', es: 'villancico', enDef: 'A traditional religious or festive song sung at Christmas', pos: 'noun', topic: 'Christmas', course: '2ESO', unit: 0, taboo: ['song', 'sing', 'Christmas'], isChristmas: true },
  { word: 'icicle', es: 'carámbano', enDef: 'A hanging pointed spike of frozen water formed in freezing weather', pos: 'noun', topic: 'Winter', course: '2ESO', unit: 0, taboo: ['ice', 'roof', 'frozen'], isChristmas: true },
  { word: 'countdown', es: 'cuenta atrás', enDef: 'Counting numbers backwards to zero before midnight on New Year’s Eve', pos: 'noun', topic: 'New Year', course: '2ESO', unit: 0, taboo: ['midnight', 'ten', 'New Year'], isChristmas: true },

  // 3º ESO
  { word: 'tinsel', es: 'espumillón', enDef: 'Long shiny metallic strips wrapped around a Christmas tree', pos: 'noun', topic: 'Christmas', course: '3ESO', unit: 0, taboo: ['shiny', 'tree', 'silver'], isChristmas: true },
  { word: 'wreath', es: 'corona navideña', enDef: 'A circular ring of green branches and berries hung on a front door', pos: 'noun', topic: 'Christmas', course: '3ESO', unit: 0, taboo: ['door', 'circle', 'holly'], isChristmas: true },
  { word: 'mistletoe', es: 'muérdago', enDef: 'A winter plant with white berries under which people traditionally kiss', pos: 'noun', topic: 'Christmas', course: '3ESO', unit: 0, taboo: ['kiss', 'plant', 'green'], isChristmas: true },
  { word: 'cracker', es: 'petardo sorpresa inglés', enDef: 'A cardboard tube pulled by two people at British Christmas dinner for a paper hat and joke', pos: 'noun', topic: 'UK Tradition', course: '3ESO', unit: 0, taboo: ['pull', 'bang', 'paper hat'], isChristmas: true },
  { word: 'blizzard', es: 'ventisca', enDef: 'A severe winter storm with heavy blowing snow and strong winds', pos: 'noun', topic: 'Weather', course: '3ESO', unit: 0, taboo: ['storm', 'snow', 'wind'], isChristmas: true },
  { word: 'wrapping paper', es: 'papel de regalo', enDef: 'Decorative coloured paper used to cover presents before giving them', pos: 'noun', topic: 'Christmas', course: '3ESO', unit: 0, taboo: ['present', 'tape', 'hide'], isChristmas: true },
  { word: 'nutcracker', es: 'cascanueces', enDef: 'A wooden soldier figurine famous from Tchaikovsky’s Christmas ballet', pos: 'noun', topic: 'Culture', course: '3ESO', unit: 0, taboo: ['ballet', 'soldier', 'nuts'], isChristmas: true },
  { word: 'pinecone', es: 'piña de pino', enDef: 'The woody seed fruit that falls from evergreen fir or pine trees', pos: 'noun', topic: 'Nature', course: '3ESO', unit: 0, taboo: ['tree', 'forest', 'seeds'], isChristmas: true },

  // 4º ESO
  { word: 'boxing day', es: '26 de diciembre (Reino Unido)', enDef: 'The public holiday on 26 December in the UK famous for football and sales', pos: 'noun', topic: 'UK Culture', course: '4ESO', unit: 0, taboo: ['December', 'UK', 'sales'], isChristmas: true },
  { word: 'pantomime', es: 'obra cómica navideña', enDef: 'A musical comedy stage show performed for families in Britain around Christmas', pos: 'noun', topic: 'UK Culture', course: '4ESO', unit: 0, taboo: ['theatre', 'British', 'fairy tale'], isChristmas: true },
  { word: 'resolution', es: 'propósito de Año Nuevo', enDef: 'A firm promise you make to yourself on 1 January to improve a habit', pos: 'noun', topic: 'New Year', course: '4ESO', unit: 0, taboo: ['New Year', 'promise', 'January'], isChristmas: true },
  { word: 'fairy lights', es: 'luces de hadas / guirnalda', enDef: 'Strings of tiny electric bulbs used to decorate trees and streets', pos: 'noun', topic: 'Christmas', course: '4ESO', unit: 0, taboo: ['bulbs', 'tree', 'glow'], isChristmas: true },
  { word: 'frostbite', es: 'congelación (en la piel)', enDef: 'Injury to fingers, toes or nose caused by extreme freezing temperatures', pos: 'noun', topic: 'Health & Winter', course: '4ESO', unit: 0, taboo: ['freezing', 'fingers', 'cold'], isChristmas: true },
  { word: 'polar bear', es: 'oso polar', enDef: 'A huge white Arctic predator adapted to living on sea ice', pos: 'noun', topic: 'Nature', course: '4ESO', unit: 0, taboo: ['Arctic', 'white', 'ice'], isChristmas: true },

  // 1º BACH
  { word: 'aurora', es: 'aurora boreal', enDef: 'Natural curtains of green and violet light dancing across polar night skies', pos: 'noun', topic: 'Polar Sky', course: '1BACH', unit: 0, taboo: ['northern lights', 'sky', 'Arctic'], isChristmas: true },
  { word: 'eggnog', es: 'ponche de huevo', enDef: 'A rich traditional North American winter drink made with milk, cream, sugar and eggs', pos: 'noun', topic: 'US Culture', course: '1BACH', unit: 0, taboo: ['drink', 'eggs', 'cinnamon'], isChristmas: true },
  { word: 'mince pie', es: 'pastelillo navideño de frutas', enDef: 'A small British sweet pastry filled with spiced dried fruit and eaten in December', pos: 'noun', topic: 'UK Food', course: '1BACH', unit: 0, taboo: ['pastry', 'fruit', 'British'], isChristmas: true },
  { word: 'winter solstice', es: 'solsticio de invierno', enDef: 'The astronomical day in December with the shortest daylight and longest night', pos: 'noun', topic: 'Science & Culture', course: '1BACH', unit: 0, taboo: ['shortest', 'night', 'December'], isChristmas: true },
  { word: 'generosity', es: 'generosidad', enDef: 'The quality of freely giving time, help or gifts without expecting anything back', pos: 'noun', topic: 'Values', course: '1BACH', unit: 0, taboo: ['give', 'kind', 'share'], isChristmas: true },
  { word: 'hibernation', es: 'hibernación', enDef: 'A deep winter sleep in which animals lower their body temperature to save energy', pos: 'noun', topic: 'Nature', course: '1BACH', unit: 0, taboo: ['sleep', 'winter', 'bear'], isChristmas: true }
];

export const CHRISTMAS_SPEAKING_TOPICS = [
  'The funniest or weirdest Christmas gift I ever got',
  'Surviving a huge Christmas family dinner',
  'What I would do if I got snowed in at school',
  'My honest New Year’s resolutions (that I might actually keep!)',
  'Winter holidays: snowy mountains vs. sunny beach',
  'If I were Santa’s logistics manager for one night',
  'The best Christmas film ever made (and why)',
  'A Secret Santa disaster or surprise',
  'How winter traditions in Extremadura compare to the UK',
  'My ideal playlist for a cold December evening',
  'Is December about consumerism or real connection?',
  'If I could invent a brand-new festive tradition',
  'The worst winter weather experience I remember',
  'What I am most grateful for from this school year',
  'Twelve grapes at midnight: pressure or fun?',
  'Do Ugly Christmas Jumpers deserve a comeback?',
  'If I could travel anywhere in the world this December',
  'One skill I want to master next year'
];

export const CHRISTMAS_ROSCO_CLUES = {
  A: [
    { answer: 'aurora', type: 'starts', clue: 'Curtains of glowing green and purple lights across the Arctic winter sky.', course: '1BACH', unit: 0, isChristmas: true },
    { answer: 'angel', type: 'starts', clue: 'Winged figure often placed at the very top of a Christmas tree.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  B: [
    { answer: 'blizzard', type: 'starts', clue: 'Severe snowstorm with freezing winds and almost zero visibility.', course: '3ESO', unit: 0, isChristmas: true },
    { answer: 'bell', type: 'starts', clue: 'Metal instrument that jingles on Santa’s sleigh.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  C: [
    { answer: 'chimney', type: 'starts', clue: 'Pipe on the roof where Santa famously enters houses on Christmas Eve.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'carol', type: 'starts', clue: 'Traditional festive song sung in December.', course: '2ESO', unit: 0, isChristmas: true }
  ],
  D: [
    { answer: 'december', type: 'starts', clue: 'Twelfth and final month of the calendar year.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'donate', type: 'starts', clue: 'Verb meaning to give toys, clothes or money to charity during winter.', course: '3ESO', unit: 0, isChristmas: true }
  ],
  E: [
    { answer: 'elf', type: 'starts', clue: 'Pointy-eared magical toy-maker working at the North Pole.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'eggnog', type: 'starts', clue: 'Sweet creamy American holiday drink dusted with cinnamon.', course: '1BACH', unit: 0, isChristmas: true }
  ],
  F: [
    { answer: 'fireplace', type: 'starts', clue: 'Warm hearth where stockings are hung and logs crackle.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'frostbite', type: 'starts', clue: 'Skin injury caused by exposure to extreme freezing temperatures.', course: '4ESO', unit: 0, isChristmas: true }
  ],
  G: [
    { answer: 'gingerbread', type: 'starts', clue: 'Spiced sweet biscuit shaped into little men or decorated houses.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'grinch', type: 'starts', clue: 'Famous green Dr. Seuss character who tries to steal Christmas.', course: '2ESO', unit: 0, isChristmas: true }
  ],
  H: [
    { answer: 'holiday', type: 'starts', clue: 'Period of rest and celebration away from school.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'holly', type: 'starts', clue: 'Prickly green winter bush with bright red berries.', course: '3ESO', unit: 0, isChristmas: true }
  ],
  I: [
    { answer: 'icicle', type: 'starts', clue: 'Pointed spike of frozen water hanging from a cold roof.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'iceberg', type: 'starts', clue: 'Giant floating block of Arctic ice — mostly hidden underwater.', course: '3ESO', unit: 0, isChristmas: true }
  ],
  J: [
    { answer: 'jingle', type: 'starts', clue: 'Light ringing sound made by small metal bells.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'january', type: 'starts', clue: 'First month of the New Year when resolutions begin.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  K: [
    { answer: 'kindness', type: 'starts', clue: 'Being warm, caring and generous toward others.', course: '3ESO', unit: 0, isChristmas: true },
    { answer: 'knitting', type: 'starts', clue: 'Making warm wool scarves and Christmas jumpers using two needles.', course: '4ESO', unit: 0, isChristmas: true }
  ],
  L: [
    { answer: 'lantern', type: 'starts', clue: 'Portable lamp with a protective glass case lighting dark winter streets.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'laponia', type: 'starts', clue: 'Arctic region in northern Finland home to Rovaniemi (Santa’s Village).', course: '1ESO', unit: 0, isChristmas: true }
  ],
  M: [
    { answer: 'mistletoe', type: 'starts', clue: 'Festive plant with white berries under which people share a kiss.', course: '3ESO', unit: 0, isChristmas: true },
    { answer: 'midnight', type: 'starts', clue: 'Twelve o’clock at night on 31 December when the countdown ends.', course: '2ESO', unit: 0, isChristmas: true }
  ],
  N: [
    { answer: 'nutcracker', type: 'starts', clue: 'Wooden soldier character from Tchaikovsky’s famous Christmas ballet.', course: '3ESO', unit: 0, isChristmas: true },
    { answer: 'north pole', type: 'starts', clue: 'Icy northernmost point of Earth where Santa’s workshop is located.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  O: [
    { answer: 'ornament', type: 'starts', clue: 'Decorative glass bauble or star hung on a Christmas tree.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'overcoat', type: 'starts', clue: 'Long heavy coat worn outdoors during winter freezes.', course: '4ESO', unit: 0, isChristmas: true }
  ],
  P: [
    { answer: 'penguin', type: 'starts', clue: 'Black-and-white flightless bird that loves icy waters.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'pantomime', type: 'starts', clue: 'Traditional British musical comedy theatre show at Christmas.', course: '4ESO', unit: 0, isChristmas: true }
  ],
  Q: [
    { answer: 'quilt', type: 'starts', clue: 'Thick warm stitched blanket that keeps your bed cosy in winter.', course: '4ESO', unit: 0, isChristmas: true },
    { answer: 'queue', type: 'starts', clue: 'Long line of Christmas shoppers waiting at the checkout.', course: '2ESO', unit: 0, isChristmas: true }
  ],
  R: [
    { answer: 'reindeer', type: 'starts', clue: 'Antlered Arctic mammal like Rudolph that pulls Santa’s sleigh.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'resolution', type: 'starts', clue: 'Promise you make on New Year’s Day to start a good habit.', course: '4ESO', unit: 0, isChristmas: true }
  ],
  S: [
    { answer: 'sleigh', type: 'starts', clue: 'Flying runner-sled used by Santa to deliver presents.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'stocking', type: 'starts', clue: 'Large decorative sock hung above the fireplace on Christmas Eve.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  T: [
    { answer: 'tinsel', type: 'starts', clue: 'Sparkly metallic garland wrapped around Christmas trees.', course: '3ESO', unit: 0, isChristmas: true },
    { answer: 'turkey', type: 'starts', clue: 'Large roast bird traditionally served at British Christmas lunch.', course: '2ESO', unit: 0, isChristmas: true }
  ],
  U: [
    { answer: 'unwrap', type: 'starts', clue: 'To tear off decorative paper from a Christmas present.', course: '2ESO', unit: 0, isChristmas: true },
    { answer: 'ugly', type: 'starts', clue: 'Adjective describing hilarious colourful knitted Christmas jumpers.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  V: [
    { answer: 'vacation', type: 'starts', clue: 'American English word for the winter school holidays.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'velvet', type: 'starts', clue: 'Soft luxurious red fabric often used for Santa’s suit.', course: '1BACH', unit: 0, isChristmas: true }
  ],
  W: [
    { answer: 'wreath', type: 'starts', clue: 'Circular garland of evergreen leaves hung on a front door.', course: '3ESO', unit: 0, isChristmas: true },
    { answer: 'winter', type: 'starts', clue: 'Coldest season of the year between autumn and spring.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  X: [
    { answer: 'xmas', type: 'starts', clue: 'Common short informal spelling of Christmas.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'boxing day', type: 'contains', clue: 'Contains X: UK public holiday celebrated on 26 December.', course: '3ESO', unit: 0, isChristmas: true }
  ],
  Y: [
    { answer: 'yule', type: 'starts', clue: 'Old English word for the winter mid-winter Christmas season.', course: '1BACH', unit: 0, isChristmas: true },
    { answer: 'year', type: 'starts', clue: 'Period of 365 days that ends on 31 December.', course: '1ESO', unit: 0, isChristmas: true }
  ],
  Z: [
    { answer: 'zero', type: 'starts', clue: 'Temperature in Celsius at which water freezes into ice.', course: '1ESO', unit: 0, isChristmas: true },
    { answer: 'blizzard', type: 'contains', clue: 'Contains Z: heavy blinding snowstorm with fierce wind.', course: '3ESO', unit: 0, isChristmas: true }
  ]
};

export const CHRISTMAS_TRIVIA = [
  // 1º ESO
  { id: 'XM_101', course: '1ESO', unit: 0, category: 'Christmas Culture', prompt: 'What colour is Rudolph the reindeer’s famous nose?', correct: 'Bright red', distractors: ['Snow white', 'Golden yellow', 'Ice blue'], explanation: 'Rudolph is famous for his glowing red nose that guides Santa’s sleigh.', isChristmas: true },
  { id: 'XM_102', course: '1ESO', unit: 0, category: 'Christmas Lexis', prompt: 'Where do British children leave a stocking on Christmas Eve?', correct: 'Near the fireplace or bed', distractors: ['Inside the fridge', 'On the school bus', 'Under the garden'], explanation: 'Stockings are hung by the fireplace or at the foot of the bed.', isChristmas: true },
  { id: 'XM_103', course: '1ESO', unit: 0, category: 'Christmas Culture', prompt: 'In the UK, what do children traditionally leave out for Santa on Christmas Eve?', correct: 'A mince pie and milk (plus a carrot for Rudolph)', distractors: ['Fish and chips', 'Spaghetti and lemonade', 'Orange juice and toast'], explanation: 'British families leave a mince pie (or biscuits) and a carrot for Rudolph.', isChristmas: true },
  { id: 'XM_104', course: '1ESO', unit: 0, category: 'Christmas Lexis', prompt: 'Which phrase means "Feliz Navidad" in English?', correct: 'Merry Christmas', distractors: ['Happy Winter Day', 'Good Santa Night', 'Sunny Christmas'], explanation: '"Merry Christmas" is the classic English festive greeting.', isChristmas: true },
  { id: 'XM_105', course: '1ESO', unit: 0, category: 'Christmas Culture', prompt: 'How many legs does a reindeer have?', correct: 'Four', distractors: ['Two', 'Six', 'Eight'], explanation: 'Reindeer are four-legged Arctic deer.', isChristmas: true },
  { id: 'XM_106', course: '1ESO', unit: 0, category: 'Winter Lexis', prompt: 'Which item do you wear on your hands when you make a snowman?', correct: 'Gloves or mittens', distractors: ['Sunglasses', 'Flip-flops', 'Swimsuits'], explanation: 'Gloves and mittens keep your fingers warm in the snow.', isChristmas: true },

  // 2º ESO
  { id: 'XM_201', course: '2ESO', unit: 0, category: 'UK Culture', prompt: 'What happens when two people pull a British "Christmas cracker"?', correct: 'It pops open with a paper crown, a joke, and a small toy', distractors: ['It shoots fireworks into the sky', 'It plays rock music', 'It turns into ice cream'], explanation: 'Christmas crackers are cardboard tubes pulled at UK Christmas dinner.', isChristmas: true },
  { id: 'XM_202', course: '2ESO', unit: 0, category: 'US/UK Culture', prompt: 'Which iconic green character tries to ruin Christmas for Whoville?', correct: 'The Grinch', distractors: ['Shrek', 'Yoda', 'Hulk'], explanation: 'Dr. Seuss’s Grinch lives on Mount Crumpit and plots to steal Christmas.', isChristmas: true },
  { id: 'XM_203', course: '2ESO', unit: 0, category: 'Christmas Culture', prompt: 'In Australia, what season is it during Christmas in December?', correct: 'Summer (hot & sunny)', distractors: ['Freezing winter', 'Snowy autumn', 'Rainy spring'], explanation: 'In the Southern Hemisphere, December is mid-summer — many Australians celebrate with a beach BBQ!', isChristmas: true },
  { id: 'XM_204', course: '2ESO', unit: 0, category: 'Christmas Idioms', prompt: 'What does the winter idiom "break the ice" mean?', correct: 'Make people feel relaxed in a new social situation', distractors: ['Go ice skating on a lake', 'Drop a glass on the floor', 'End a friendship'], explanation: '"Break the ice" means starting a friendly conversation to remove awkwardness.', isChristmas: true },
  { id: 'XM_205', course: '2ESO', unit: 0, category: 'Christmas Culture', prompt: 'Which traditional song starts with "Dashing through the snow, in a one-horse open sleigh"?', correct: 'Jingle Bells', distractors: ['Silent Night', 'Last Christmas', 'We Will Rock You'], explanation: 'Written in 1857, Jingle Bells was actually the first song ever played in space!', isChristmas: true },
  { id: 'XM_206', course: '2ESO', unit: 0, category: 'New Year', prompt: 'What is "Hogmanay" in Scotland?', correct: 'The Scottish celebration of New Year’s Eve', distractors: ['A type of roast turkey', 'A winter snowstorm', 'Santa’s workshop'], explanation: 'Hogmanay is Scotland’s famous New Year’s Eve festival with fireworks and "Auld Lang Syne".', isChristmas: true },

  // 3º ESO
  { id: 'XM_301', course: '3ESO', unit: 0, category: 'UK Culture', prompt: 'What is "Boxing Day" (26 December) in the UK?', correct: 'A public holiday originally for giving gift boxes to workers and the poor', distractors: ['A day when everyone fights in boxing rings', 'The day people throw away cardboard', 'The first day of spring'], explanation: 'Historically, employers gave servants and tradespeople a "Christmas Box" on 26 December.', isChristmas: true },
  { id: 'XM_302', course: '3ESO', unit: 0, category: 'Christmas Idioms', prompt: 'If a teacher says "I am snowed under with work", what do they mean?', correct: 'They have way too much work to do', distractors: ['Their car is stuck in a blizzard', 'They are going skiing', 'They cancelled all homework'], explanation: '"Snowed under" = overwhelmed by a huge pile of tasks or messages.', isChristmas: true },
  { id: 'XM_303', course: '3ESO', unit: 0, category: 'Literature', prompt: 'Who wrote the classic Victorian story "A Christmas Carol" featuring Ebenezer Scrooge?', correct: 'Charles Dickens', distractors: ['William Shakespeare', 'J.K. Rowling', 'Roald Dahl'], explanation: 'Charles Dickens published "A Christmas Carol" in 1843, shaping modern Christmas traditions.', isChristmas: true },
  { id: 'XM_304', course: '3ESO', unit: 0, category: 'Christmas Culture', prompt: 'Under which winter plant are people traditionally supposed to kiss at Christmas?', correct: 'Mistletoe', distractors: ['Cactus', 'Sunflower', 'Bamboo'], explanation: 'Hanging mistletoe in doorways is an old British winter tradition.', isChristmas: true },
  { id: 'XM_305', course: '3ESO', unit: 0, category: 'Christmas Idioms', prompt: 'What does "the tip of the iceberg" mean?', correct: 'Only a tiny visible part of a much bigger problem or situation', distractors: ['The coldest day of the year', 'A delicious ice cream cone', 'The top of a Christmas tree'], explanation: 'About 90% of an iceberg is hidden underwater, so "the tip of the iceberg" means just the surface.', isChristmas: true },
  { id: 'XM_306', course: '3ESO', unit: 0, category: 'False Friends', prompt: 'Careful! What does the English word "present" NOT mean in a Christmas context?', correct: 'Current / actual (Wait — "present" means gift OR current, whereas "pretend" means fingir!)', distractors: ['Gift', 'A wrapped box', 'A surprise item'], explanation: 'Remember: "present" = gift, while "carpet" ≠ carpeta and "actually" ≠ actualmente!', isChristmas: true },

  // 4º ESO
  { id: 'XM_401', course: '4ESO', unit: 0, category: 'UK Culture', prompt: 'In a traditional British Christmas "Pantomime" (Panto), what do audiences shout at the actors?', correct: 'Interactive lines like "He’s behind you!" and "Oh yes it is!"', distractors: ['Complete silence like an opera', 'Only applause at the end', 'Latin prayers'], explanation: 'British Pantomime thrives on noisy audience participation, slapstick comedy and fairy tales.', isChristmas: true },
  { id: 'XM_402', course: '4ESO', unit: 0, category: 'Winter Idioms', prompt: 'If someone "gets cold feet" right before an important event, they...', correct: 'Suddenly become nervous and hesitate to go ahead', distractors: ['Forget to put on wool socks', 'Win a winter marathon', 'Speak angrily to friends'], explanation: '"Get cold feet" = lose courage or feel too anxious right before a big decision.', isChristmas: true },
  { id: 'XM_403', course: '4ESO', unit: 0, category: 'Christmas Culture', prompt: 'What does the traditional New Year’s song "Auld Lang Syne" literally mean in Scots?', correct: 'Days gone by / For old times’ sake', distractors: ['Happy snowy midnight', 'Cheers to the future', 'Ring the golden bells'], explanation: 'Written down by Robert Burns in 1788, it celebrates old friendships at midnight on 31 December.', isChristmas: true },
  { id: 'XM_404', course: '4ESO', unit: 0, category: 'Christmas Culture', prompt: 'Which Japanese fast-food chain famously became a massive Christmas Eve dinner tradition in Japan?', correct: 'KFC (Kentucky Fried Chicken)', distractors: ['Taco Bell', 'Subway', 'Domino’s'], explanation: 'Since a 1974 marketing campaign ("Kurisumasu ni wa Kentakkii!"), millions order KFC for Christmas.', isChristmas: true },
  { id: 'XM_405', course: '4ESO', unit: 0, category: 'Grammar in Context', prompt: 'Choose the accurate sentence for a Christmas wish:', correct: 'I wish it would snow on Christmas Day!', distractors: ['I wish it snows on Christmas Day!', 'I wish it will snow on Christmas Day!', 'I wish snowing on Christmas Day!'], explanation: 'Wishes for a change in external situation or weather use "wish + subject + would + infinitive".', isChristmas: true },
  { id: 'XM_406', course: '4ESO', unit: 0, category: 'Winter Idioms', prompt: 'What does "leave someone out in the cold" mean?', correct: 'Exclude or ignore someone from a group or activity', distractors: ['Forget to close the front door', 'Send someone to buy ice', 'Give someone a winter coat'], explanation: 'To leave someone out in the cold = exclude them unfairly from plans or benefits.', isChristmas: true },

  // 1º BACH
  { id: 'XM_501', course: '1BACH', unit: 0, category: 'Etymology & Culture', prompt: 'Why is Christmas sometimes abbreviated as "Xmas"?', correct: 'The "X" is the Greek letter Chi, the first letter of Christos (Christ)', distractors: ['Advertising agencies invented it in 1990', 'Because X stands for "eXtra gifts"', 'It was a typo on an early US stamp'], explanation: 'Used since at least the 16th century, "X" represents the Greek initial Χ (Chi) for Christ.', isChristmas: true },
  { id: 'XM_502', course: '1BACH', unit: 0, category: 'Advanced Idioms', prompt: 'What does "not have a snowball’s chance in hell" mean?', correct: 'Have absolutely zero possibility of succeeding', distractors: ['Enjoy skiing in warm weather', 'Make a lucky last-minute guess', 'Save money during December sales'], explanation: 'An emphatic idiom meaning no chance whatsoever.', isChristmas: true },
  { id: 'XM_503', course: '1BACH', unit: 0, category: 'Science & Culture', prompt: 'In the Northern Hemisphere, what happens on the Winter Solstice (~21 Dec)?', correct: 'The shortest day and longest night of the year', distractors: ['Equal 12-hour day and 12-hour night', 'The Earth is farthest from the Sun', 'Aurora Borealis disappears completely'], explanation: 'Because the North Pole tilts farthest away from the Sun, 21 December brings the longest night.', isChristmas: true },
  { id: 'XM_504', course: '1BACH', unit: 0, category: 'Advanced Idioms', prompt: 'If a company puts a project "on ice", what have they done?', correct: 'Postponed or paused it temporarily', distractors: ['Launched it with a huge budget', 'Frozen their computers by mistake', 'Sold it to a winter resort'], explanation: '"Put something on ice" = suspend or delay a plan until later.', isChristmas: true },
  { id: 'XM_505', course: '1BACH', unit: 0, category: 'History & Culture', prompt: 'Which 17th-century English leader actually banned Christmas celebrations in 1647?', correct: 'Oliver Cromwell (and the Puritans)', distractors: ['King Henry VIII', 'Queen Victoria', 'Winston Churchill'], explanation: 'Puritan Parliament abolished Christmas festivities from 1647 until the Restoration in 1660.', isChristmas: true },
  { id: 'XM_506', course: '1BACH', unit: 0, category: 'Advanced Collocations', prompt: 'Choose the natural English collocation for New Year:', correct: 'Make a New Year’s resolution — and stick to it', distractors: ['Do a New Year’s resolution — and glue to it', 'Have a New Year’s resolution — and stay to it', 'Take a New Year’s resolution — and catch to it'], explanation: 'We "make" a resolution and "stick to" (keep) it.', isChristmas: true }
];

export const ADVENT_DOORS = [
  { day: 13, title: 'Snowball Sprint', gameId: 'verbolab', multiplier: 1.5, badge: 'x1.5 CUP', desc: '10 rapid-fire Irregular Verbs with Gift Steal!' },
  { day: 14, title: 'Polar Rosco', gameId: 'pasapalabra', multiplier: 1.5, badge: 'x1.5 CUP', desc: 'A–Z Christmas & Curriculum Rosco Showdown.' },
  { day: 15, title: 'Secret Elf', gameId: 'hiddenword', multiplier: 2, badge: 'x2 ORAL', desc: 'Hidden Word Speaking Studio — double points!' },
  { day: 16, title: 'Aurora Quiz', gameId: 'showdown', multiplier: 1.5, badge: 'x1.5 QUIZ', desc: 'Lightning Grammar, False Friends & Christmas Trivia.' },
  { day: 17, title: 'Taboo Blizzard', gameId: 'hotseat', multiplier: 1.5, badge: 'x1.5 TEAM', desc: 'Hot Seat lexical sprint without forbidden words!' },
  { day: 18, title: 'North Pole Wheel', gameId: 'verbwheel', multiplier: 2, badge: 'x2 SPIN', desc: 'Spin the Polar Roulette for Verbs or Vocab!' },
  { day: 19, title: 'Grinch Ambush!', gameId: 'grinch', multiplier: 2, badge: 'CO-OP x2', desc: 'Defend the class points against the Grinch!' },
  { day: 20, title: 'Verb Avalanche', gameId: 'verbolab', multiplier: 2, badge: 'x2 SPEED', desc: 'Double Cup points on Irregular Verbs!' },
  { day: 21, title: 'Winter Solstice Quiz', gameId: 'showdown', multiplier: 2, badge: 'x2 CULTURE', desc: 'Double Cup points on Showdown Arena!' },
  { day: 22, title: 'Santa’s Hot Seat', gameId: 'hotseat', multiplier: 2, badge: 'x2 TABOO', desc: 'Fast festive definitions for double points!' },
  { day: 23, title: 'Golden Rosco', gameId: 'pasapalabra', multiplier: 2, badge: 'x2 ROSCO', desc: 'Double points on every Rosco letter!' },
  { day: 24, title: 'Grand Christmas Finale', gameId: 'grinch', multiplier: 3, badge: 'x3 FINALE', desc: 'Final Grinch Boss + Cup Championship!' }
];
