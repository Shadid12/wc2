// Offline production tool. Only the resulting MP3 files belong in the browser.
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';

// Clips are saved as assets/voices/<unit>/<voice>-<line>.mp3, or <line>.mp3 for a unit with one voice.
// Bracketed words direct the delivery and are not spoken.
const casts = {
  harvester: {
    voices: {
      male: 'JBFqnCBsd6RMkjVDRZzb',   // George
      female: 'pFZP5JQG7iQjIQuC4Bku', // Lily
    },
    lines: {
      wood: '[confident] Aye, to the woods!',
      build: "[confident] I'll set the beams!",
      mine: '[confident] To the mines!',
      ready: '[confident] Aye, right away!',
      concord: '[confident] For the Concord!',
    },
  },
  // Line names are <moment>-<take>; keep them in step with troopLines in js/audio.js.
  warrior: {
    voices: { '': 'TLS15X9bCEDl1vGoUK57' }, // Fjalar, a gruff Scot from the shared voice library
    lines: {
      'ready-1': "[proud] Ma lamp's lit, and ma axe is keen!",
      'select-1': '[gruff] Aye, whit is it?',
      'select-2': "[gruff] Ma axe is yours, chief.",
      'select-3': "[gruff] Spit it oot, then!",
      'move-1': "[gruff] Aye, I'm away!",
      'move-2': '[gruff] Right ye are!',
      'move-3': "[gruff] Och, fine, I'm goin'!",
      'attack-1': '[shouting] Have at them, lads!',
      'attack-2': "[shouting] I'll split ye like kindlin'!",
      'attack-3': '[shouting] For the Concord!',
      'hold-1': "[defiant] They'll no' get past me!",
    },
  },
  knight: {
    voices: { '': 'onwK4e9ZLuTAKqWW03F9' }, // Daniel, a crisp and courtly Englishman
    lines: {
      'ready-1': '[proud] Saddled, sworn, and at your service!',
      'select-1': '[noble] My lance is yours.',
      'select-2': '[noble] What does the Concord ask?',
      'select-3': '[wry] Speak. My horse grows restless.',
      'move-1': '[confident] At the gallop!',
      'move-2': '[confident] We ride!',
      'move-3': '[confident] Onward, old friend!',
      'attack-1': '[shouting] Charge!',
      'attack-2': '[shouting] Ride them down!',
      'attack-3': '[shouting] For hearth and honour!',
      'hold-1': '[resolute] Here I stand, by my oath!',
    },
  },
};

const client = new ElevenLabsClient();
for (const [unit, { voices, lines }] of Object.entries(casts)) {
  const folder = new URL(`../assets/voices/${unit}/`, import.meta.url);
  await mkdir(folder, { recursive: true });
  for (const [id, text] of Object.entries(lines)) {
    for (const [voice, voiceId] of Object.entries(voices)) {
      const name = voice ? `${voice}-${id}` : id, file = new URL(`${name}.mp3`, folder);
      // A rerun after interruption must not spend credits on existing clips.
      if (existsSync(file)) continue;
      try {
        const audio = await client.textToSpeech.convert(voiceId, {
          text,
          modelId: 'eleven_v4',
          outputFormat: 'mp3_44100_128',
          voiceSettings: { stability: .5, similarityBoost: .8 },
        });
        const chunks = await Readable.fromWeb(audio).toArray();
        const mp3 = Buffer.concat(chunks);
        if (!mp3.length) throw new Error('Empty recording');
        await writeFile(file, mp3, { flag: 'wx' });
        console.log(`${unit} / ${name}: ${mp3.length} bytes`);
      } catch (err) {
        console.error(`Could not create ${unit} / ${name}:`, err.statusCode, err.body?.detail?.status ?? err.code ?? err.name);
        process.exit(1);
      }
    }
  }
}
