export const guideSections = [
  {
    id: 'start',
    title: 'Explore the square',
    text: 'The map stays above the terminal. @ marks your position, . is walkable ground, and # is a wall. Walk up, down, left, or right one tile at a time. A blocked move leaves you on the same tile. Use help walk for the exact syntax.',
    code: 'walk up\nwalk down',
  },
  {
    id: 'editor',
    title: 'Your code workspace',
    text: 'Use ls to see your files, edit route.sc or vim route.sc to open one, and run route.sc to run it. Your script workspace is available from anywhere on the map. In the normal editor, Ctrl+S saves and exits, Ctrl+Q discards and exits, and Ctrl+Enter saves, exits, and runs. Vim uses :w, :q, :q!, :wq/:x, and :run.',
  },
  {
    id: 'scripts',
    title: 'The shell is the language',
    text: 'Type statements directly or save the same source in a .sc file. run opens a fresh script scope at your current position. Use Shift+Enter to add a line, Tab to complete, and Up/Down to browse terminal history.',
    code: 'let direction = "right"\nwalk $direction',
  },
  {
    id: 'pipelines',
    title: 'Pipe structured values',
    text: 'Use | to pass typed values between commands. Ranges such as 1..3 provide lists for loops and pipelines. Use a callback with each to transform every item.',
    code: '1..3 | each {|step| $step * 2}',
  },
  {
    id: 'recovery',
    title: 'Saves and recovery',
    text: 'Your position, workspace files, and editor drafts are saved in this browser. Terminal output, history, and interpreter declarations are never saved. Use save export or save import to handle backups.',
  },
  {
    id: 'ai',
    title: 'Ask about Shellcraft',
    text: 'Put your question in double quotes. The first run downloads a local model in a WebGPU browser. Answers stream into the terminal, and Ctrl+C stops the current request.',
    code: 'ai "How do I loop over a list in Shellcraft?"',
  },
] as const;
