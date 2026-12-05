// lines.js — everything Nadhem says. Edit freely, no code here.
// Tunisian derja is written the way it's texted (3 = ع, 7 = ح, 9 = ق, 5 = خ).
window.LINES = {
  greet: ['Wa sahbi!', 'Yo!', 'Ahla ahla.', 'Wesh, ça va ?', 'Chnowa a7wel?', 'Present.', 'You rang?'],

  // ~35 internet slang lines
  slang: [
    'Gng we cooked fr', 'Ts so tuff', 'Aura +1000', 'Unc behavior detected', "We're so back",
    "It's so over", 'Locked in.', 'No cap.', 'This is lowkey peak', 'Main character energy',
    'Who let bro cook?', 'Bro is NOT him', 'Ate and left no crumbs', "That's crazy, anyway",
    'Ratio + touch grass', 'Delulu is the solulu', 'Big W', 'Massive L', 'Sigma grindset',
    'Caught in 4K', 'Not the vibe', 'Say less', 'Bet.', 'Mid.', 'Real.', 'Fr fr',
    'Lowkey hungry, highkey starving', 'Built different', 'Let him cook', 'Rizz levels: critical',
    'I fear no man. But that inbox...', 'POV: you opened another tab', 'Respectfully, no',
    'Stay hydrated, king', 'NPC behavior. Couldn\'t be me',
  ],

  // optional local lines: Tunisian derja + French
  local: [
    'Wa sahbi', 'Labes? Hamdoulah.', 'Yezzi mel khedma, ija nechrbou kahwa', 'Ya3tik essa7a',
    'Barcha khedma lyoum', 'Behi behi', 'Mriguel', 'Sahbi enti mouch normal', 'Chbik?',
    'Allah ghaleb', 'Yezzi 3ad!', '3la rou7ek', 'Ma3andich weld', 'Saber, saber...',
    'Allez, on lâche rien', "C'est carré", 'Pause café ?', "T'inquiète, je gère",
    'Ça passe crème', "J'ai la flemme", 'Wesh la famille', 'Bon bah... au boulot',
  ],

  drag: ['Put me down!', 'Sahbi nazzelni!', 'Woah woah woah', 'Lâche-moi !', 'I get motion sick bro'],
  land: ['Oof.', 'Stuck the landing.', 'Ya rabi...', 'Ok that was fun', '10/10 would fly again'],
  grumpy: ['Hey! I was sleeping.', 'Five more minutes...', 'Yezzi, khallini norgod', 'Rude.', 'Laisse-moi dormir...'],
  fitCheck: ['Fit check.', 'Drip.', 'Bsa77a lia', 'Outfit change, aura up'],

  mood: {
    sleepy: ['Need kahwa. Now.', 'Who invented mornings?', 'Brain still loading...', 'Ok... waking up... slowly'],
    hungry: ['Lablebi would hit right now', 'Is it lunch? It feels like lunch', 'A mlewi... just one mlewi', 'Stomach is growling bro'],
    hyped: ['LET\'S GOOO', 'Energy is crazy rn', 'Who wants to dance?', 'We are SO locked in'],
    tired: ['Why are we still awake?', 'Bed is calling', 'Eyes closing on their own', 'Night mode activated'],
  },

  // time-aware lines; {time} becomes the current time
  time: {
    late: ["It's {time}. Why are we awake?", "{time}... sahbi, go to sleep", 'Even the pigeons are asleep'],
    lunch: ["It's lunch time. Don't argue.", 'Lunch break. Non négociable.'],
    weekend: ["It's the weekend and we're on the PC?", 'Weekend mode: on', 'Samedi... ou dimanche, peu importe'],
    monday: ['Monday again. Courage.', 'Lundi... allez.'],
    friday: ['Jom3a mabrouka!', 'Friday! Almost free'],
  },
};
