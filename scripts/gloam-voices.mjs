// Offline production tool. Only the resulting MP3 files belong in the browser.
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';

// Clips are saved as assets/voices/<unit>/<voice>-<line>.mp3, or <line>.mp3 for a unit with one voice.
// Bracketed words direct the delivery and are not spoken.
// Line names are <moment>-<take>; keep them in step with troopLines in js/audio.js.
const casts = {
  grubber: {
    voices: { '': 'o7bn7T3k6h58H9hn9j3y' }, // Álfwyn, a small and squeaky creature voice from the shared library
    lines: {
      'ready-1': '[excited] Cap on, goggles bright, ready to dig!',
      'select-1': '[curious] Hm? Need a little digger?',
      'select-2': '[eager] Fork and spores, all ready!',
      'select-3': '[cheerful] Ooh, what are we growing?',
      'move-1': '[eager] Pitter-patter, off I go!',
      'move-2': '[cheerful] Right through the moss!',
      'move-3': '[excited] Little boots, quick, quick!',
      'build-1': '[warm] Tuck the spore in, hum it tall!',
      'build-2': '[cheerful] Grow, little roots, grow!',
      'wood-1': '[eager] Big axe, big timber!',
      'wood-2': '[cheerful] Off to chop the marsh-wood!',
      'mine-1': '[excited] Ooh, shiny amber ore!',
      'mine-2': '[eager] Down into the seam!',
      'aether-1': '[delighted] Ooh, fizzy aether mist!',
      'aether-2': '[eager] Drinking up the blue vapour!',
      'mend-1': "[warm] Fresh spores'll mend that right up!",
      'mend-2': '[cheerful] Pat, pat, good as new!',
      'attack-1': '[feisty] Shoo! Mind the bog-fork!',
      'attack-2': '[fierce] For the Worldroot! Poke, poke!',
      'attack-3': '[indignant] Off our moss, you bully!',
    },
  },
  moth: {
    voices: { '': 'hbB2qXyS2GMyyZIZyhAH' }, // Bella, a deep and haunting British voice from the shared library
    lines: {
      'ready-1': '[mysterious] Wings unfurled, lantern lit. Dusk rises.',
      'select-1': '[hushed] Yes? The owl-eyes watch.',
      'select-2': '[mysterious] What stirs beneath the gloam?',
      'select-3': '[calm] Speak. My lantern burns low.',
      'move-1': '[soft] On silent wings.',
      'move-2': '[serene] Adrift upon the mire.',
      'move-3': '[hushed] Over reed and root.',
      'attack-1': '[cold] Shake the bitter dust!',
      'attack-2': '[fierce] Burn beneath my wings!',
      'attack-3': '[menacing] Ash and scale upon them!',
      'hold-1': '[resolute] Still as twilight, watching.',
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
          voiceSettings: { stability: .45, similarityBoost: .8 },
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
