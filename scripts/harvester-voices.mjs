// Offline production tool. Only the resulting MP3 files belong in the browser.
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';

const voices = {
  male: 'JBFqnCBsd6RMkjVDRZzb',   // George
  female: 'pFZP5JQG7iQjIQuC4Bku', // Lily
};
const lines = {
  wood: 'Aye, to the woods!',
  build: "I'll set the beams!",
  mine: 'To the mines!',
  ready: 'Aye, right away!',
  concord: 'For the Concord!',
};

const client = new ElevenLabsClient();
const folder = new URL('../assets/voices/harvester/', import.meta.url);
await mkdir(folder, { recursive: true });
for (const [id, text] of Object.entries(lines)) {
  for (const [voice, voiceId] of Object.entries(voices)) {
    const file = new URL(`${voice}-${id}.mp3`, folder);
    // A rerun after interruption must not spend credits on existing clips.
    if (existsSync(file)) continue;
    try {
      const audio = await client.textToSpeech.convert(voiceId, {
        text: `[confident] ${text}`,
        modelId: 'eleven_v4',
        outputFormat: 'mp3_44100_128',
        voiceSettings: { stability: .5, similarityBoost: .8 },
      });
      const chunks = await Readable.fromWeb(audio).toArray();
      const mp3 = Buffer.concat(chunks);
      if (!mp3.length) throw new Error('Empty recording');
      await writeFile(file, mp3, { flag: 'wx' });
      console.log(`${voice} / ${id}: ${mp3.length} bytes`);
    } catch (err) {
      console.error(`Could not create ${voice}-${id}:`, err.statusCode, err.body?.detail?.status ?? err.code ?? err.name);
      process.exit(1);
    }
  }
}
