export type StretchMove={name:string;seconds:number;instruction:string};
export type StretchRoutine={title:string;focus:string;moves:StretchMove[]};

export const stretchRoutines:StretchRoutine[]=[
  {title:'Full-body reset',focus:'Hips, legs, chest and back',moves:[
    {name:'Half-kneeling hip-flexor stretch',seconds:60,instruction:'30 seconds per side. Tuck your pelvis gently and shift forward.'},
    {name:'Standing hamstring stretch',seconds:60,instruction:'30 seconds per side. Hinge from the hips with a long spine.'},
    {name:'Doorway chest stretch',seconds:60,instruction:'30 seconds per side. Keep the shoulder relaxed and turn away gently.'},
    {name:'Child’s pose with side reach',seconds:60,instruction:'30 seconds toward each side. Breathe into the ribs and upper back.'},
    {name:'Wall calf stretch',seconds:60,instruction:'30 seconds per side. Keep the back heel down and toes pointing forward.'}
  ]},
  {title:'Hips and shoulders',focus:'Hip rotation, quads and upper body',moves:[
    {name:'Figure-four stretch',seconds:60,instruction:'30 seconds per side. Keep the foot flexed and draw the legs in comfortably.'},
    {name:'Half-kneeling quad stretch',seconds:60,instruction:'30 seconds per side. Use a wall or bench for balance if needed.'},
    {name:'Open-book rotation',seconds:60,instruction:'30 seconds per side. Follow your top hand with your eyes.'},
    {name:'Cross-body shoulder stretch',seconds:60,instruction:'30 seconds per side. Keep the shoulder down away from your ear.'},
    {name:'Wide-knee child’s pose',seconds:60,instruction:'Ease the hips back and take slow, relaxed breaths.'}
  ]},
  {title:'Posterior-chain release',focus:'Calves, hamstrings, glutes and back',moves:[
    {name:'Downward dog pedal',seconds:60,instruction:'Alternate bending each knee slowly while lengthening the opposite calf.'},
    {name:'Supine hamstring stretch',seconds:60,instruction:'30 seconds per side. Hold behind the thigh or use a resistance band.'},
    {name:'Reclined glute stretch',seconds:60,instruction:'30 seconds per side. Keep your head and shoulders relaxed.'},
    {name:'Thread-the-needle stretch',seconds:60,instruction:'30 seconds per side. Rotate gently through the upper back.'},
    {name:'Supported deep squat hold',seconds:60,instruction:'Hold a sturdy support, keep heels grounded, and breathe steadily.'}
  ]},
  {title:'Mobility balance',focus:'Adductors, hip flexors, spine and chest',moves:[
    {name:'Adductor rock-back',seconds:60,instruction:'30 seconds per side. Keep your spine neutral and rock back slowly.'},
    {name:'Low lunge with side bend',seconds:60,instruction:'30 seconds per side. Reach up and gently lean away from the back leg.'},
    {name:'Seated spinal rotation',seconds:60,instruction:'30 seconds per side. Grow tall before rotating without forcing.'},
    {name:'Wall lat stretch',seconds:60,instruction:'Hinge back with hands supported and let the chest soften downward.'},
    {name:'Chest opener with clasped hands',seconds:60,instruction:'Draw the hands gently back and down while keeping the ribs stacked.'}
  ]}
];
