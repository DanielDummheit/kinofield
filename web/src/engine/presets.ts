// Kinofield — models, camera moves, film looks, palettes, lighting, effects.
// All names and copy are original to this project.

export const ASPECTS = ['16:9', '9:16', '1:1', '4:3'];
export const RESOLUTIONS = ['720p', '1080p'];
export const DURATIONS = [3, 5, 8, 10];
export const MODES = ['video', 'image'];

export const MODELS = [
  {
    id: 'cine-2-5',
    name: 'Cine 2.5',
    tagline: 'The flagship video model',
    hint: 'AI first frame + cinematic motion',
    badge: '1080p',
    ai: true,
    promptSuffix:
      'cinematic film still, anamorphic lens, shallow depth of field, dramatic lighting, 35mm film, ultra detailed',
  },
  {
    id: 'anime-3',
    name: 'Anime 3',
    tagline: 'Hand-drawn cel look',
    hint: 'Anime key visual + bold grade',
    badge: 'New',
    ai: true,
    promptSuffix:
      'anime key visual, hand-drawn 2D anime film still, detailed background, vibrant colors, cinematic composition, studio quality',
  },
  {
    id: 'dream-1',
    name: 'Dream 1',
    tagline: 'Surreal fantasy worlds',
    hint: 'Dreamlike key frame + soft bloom',
    ai: true,
    promptSuffix:
      'surreal cinematic fantasy still, volumetric light, intricate detail, dreamlike atmosphere, concept art, masterpiece',
  },
  {
    id: 'motion-2',
    name: 'Motion 2',
    tagline: 'Instant local engine',
    hint: 'No queue — painted on this machine',
    badge: 'Instant',
    ai: false,
    promptSuffix: 'cinematic still, bold lighting, rich colors, high detail',
  },
];

export const CAMERAS = [
  { id: 'auto', name: 'Auto', hint: 'Smart move for the scene' },
  { id: 'crash-zoom', name: 'Crash zoom', hint: 'Fast punch-in that settles' },
  { id: 'dolly-in', name: 'Dolly in', hint: 'Slow push toward the subject' },
  { id: 'dolly-out', name: 'Dolly out', hint: 'Pull back and reveal the scene' },
  { id: 'pan-right', name: 'Pan right', hint: 'Glide across the frame' },
  { id: 'pan-left', name: 'Pan left', hint: 'Glide across the frame' },
  { id: 'crane-up', name: 'Crane up', hint: 'Rise upward to the sky' },
  { id: 'orbit', name: 'Orbit', hint: 'Slow arc around the subject' },
  { id: 'handheld', name: 'Handheld', hint: 'Organic camera shake' },
  { id: 'whip-pan', name: 'Whip pan', hint: 'Snap across with motion blur' },
  { id: 'bullet-time', name: 'Bullet time', hint: 'Ramp into slow motion' },
  { id: 'zoom-pulse', name: 'Zoom pulse', hint: 'Beat-synced zoom pulse' },
  { id: 'fpv', name: 'FPV drone', hint: 'Dive through the scene' },
  { id: 'static', name: 'Locked off', hint: 'Still frame, film grain only' },
];

export const FILMS = [
  { id: 'auto', name: 'Auto', hint: 'The director picks the look' },
  { id: 'digital', name: 'Digital clean', hint: 'Crisp and true to color', prompt: 'clean digital photography, crisp detail' },
  { id: 'cine', name: 'Blockbuster', hint: 'Teal and orange cinema grade', prompt: 'cinematic color grade, teal and orange' },
  { id: '35mm', name: '35mm film', hint: 'Warm grain, classic stock', prompt: '35mm film photograph, warm tones, fine grain' },
  { id: 'golden', name: 'Golden hour', hint: 'Sun-warmed highlights', prompt: 'warm golden hour tones' },
  { id: 'cold', name: 'Cold steel', hint: 'Icy blue thriller grade', prompt: 'cold blue tones' },
  { id: 'noir', name: 'Noir', hint: 'High-contrast black and white', prompt: 'black and white film noir photograph, high contrast' },
  { id: 'vhs', name: 'VHS 1988', hint: 'Analog tape, chroma fringe', prompt: '1980s camcorder still, analog video look, warm faded colors' },
  { id: 'anime', name: 'Anime cel', hint: 'Bold, saturated, sharp', prompt: 'vibrant anime colors' },
  { id: 'dream', name: 'Dream haze', hint: 'Soft bloom and pastel glow', prompt: 'soft dreamy glow, pastel tones' },
];

export const PALETTES = [
  { id: 'auto', name: 'Auto', hint: 'Derived from your prompt' },
  { id: 'golden', name: 'Golden hour', hint: 'Amber, magenta and violet skies', prompt: 'warm golden hour palette' },
  { id: 'neon', name: 'Neon night', hint: 'Magenta and cyan against black', prompt: 'neon magenta and cyan palette, night' },
  { id: 'ocean', name: 'Ocean dawn', hint: 'Deep blues with a peach horizon', prompt: 'ocean blue and peach dawn palette' },
  { id: 'sakura', name: 'Sakura', hint: 'Soft pinks and plum shadows', prompt: 'soft pink sakura palette' },
  { id: 'forest', name: 'Forest mist', hint: 'Deep greens and pale fog', prompt: 'deep green forest mist palette' },
  { id: 'arctic', name: 'Arctic', hint: 'Icy whites and glacier blues', prompt: 'icy arctic white and blue palette' },
  { id: 'ember', name: 'Ember', hint: 'Red, orange and molten gold', prompt: 'red and orange ember palette' },
  { id: 'desert', name: 'Desert sand', hint: 'Sun-baked amber and rust', prompt: 'sun-baked desert amber palette' },
  { id: 'cosmic', name: 'Cosmic', hint: 'Violet and rose nebula', prompt: 'deep space violet and pink nebula palette' },
  { id: 'noir', name: 'Noir mono', hint: 'Black and white monochrome', prompt: 'black and white monochrome palette' },
  { id: 'cyber', name: 'Cyber', hint: 'Electric blue and hot pink', prompt: 'electric blue and hot pink cyber palette' },
  { id: 'anime', name: 'Anime sky', hint: 'Bright cel-shaded blues', prompt: 'bright anime sky palette' },
];

export const LIGHTING = [
  { id: 'auto', name: 'Auto', hint: 'Best light for the scene' },
  { id: 'golden', name: 'Golden hour', hint: 'Backlit low sun, long shadows', prompt: 'backlit golden hour sunlight, long shadows' },
  { id: 'moon', name: 'Moonlit', hint: 'Cool moonlight, deep shadows', prompt: 'cool moonlight, deep shadows' },
  { id: 'neon', name: 'Neon glow', hint: 'Colored practicals, wet reflections', prompt: 'neon glow, colored practical lights, reflections' },
  { id: 'studio', name: 'Soft studio', hint: 'Clean key light and gentle fill', prompt: 'soft studio lighting, gentle highlights' },
  { id: 'hard', name: 'Hard sun', hint: 'Harsh midday sun, crisp shadows', prompt: 'harsh midday sun, crisp shadows' },
  { id: 'overcast', name: 'Overcast', hint: 'Soft diffuse daylight, muted tones', prompt: 'soft overcast daylight, muted tones' },
  { id: 'candle', name: 'Candlelight', hint: 'Warm flicker, chiaroscuro', prompt: 'warm flickering candlelight, chiaroscuro' },
  { id: 'street', name: 'Street lamps', hint: 'Sodium lamps on wet asphalt', prompt: 'sodium street lamps at night, wet reflections' },
];

export const EFFECTS = [
  {
    id: 'crash-in',
    name: 'Crash In',
    category: 'Camera',
    prompt: 'A rally car drifting through a muddy forest corner, mud and leaves flying, low angle, motion blur',
    camera: 'crash-zoom', film: 'cine', palette: 'forest', lighting: 'overcast', model: 'cine-2-5', aspect: '16:9', likes: '12.4k',
  },
  {
    id: 'neon-rain',
    name: 'Neon Rain',
    category: 'Popular',
    prompt: 'A lone figure under a clear umbrella in a rainy neon alley, reflections on wet asphalt, vivid signs',
    camera: 'handheld', film: 'cine', palette: 'neon', lighting: 'neon', model: 'cine-2-5', aspect: '9:16', likes: '8.1k',
  },
  {
    id: 'bullet-time',
    name: 'Bullet Time',
    category: 'Camera',
    prompt: 'A skateboarder frozen mid-kickflip above a city crosswalk, water droplets hanging in the air, dusk',
    camera: 'bullet-time', film: 'cine', palette: 'golden', lighting: 'golden', model: 'cine-2-5', aspect: '16:9', likes: '9.7k',
  },
  {
    id: 'anime-dawn',
    name: 'Anime Dawn',
    category: 'Anime',
    prompt: 'A schoolgirl on a rooftop at dawn, ribbons and hair in the wind, sprawling city and clouds below, anime key visual',
    camera: 'dolly-in', film: 'anime', palette: 'sakura', lighting: 'golden', model: 'anime-3', aspect: '16:9', likes: '18.2k',
  },
  {
    id: 'vhs-summer',
    name: 'VHS Summer',
    category: 'Retro',
    prompt: 'Friends laughing on a beach boardwalk at sunset, 1980s camcorder still, warm faded colors',
    camera: 'handheld', film: 'vhs', palette: 'golden', lighting: 'golden', model: 'dream-1', aspect: '4:3', likes: '5.3k',
  },
  {
    id: 'lunar-orbit',
    name: 'Lunar Orbit',
    category: 'Sci-Fi',
    prompt: 'An astronaut floating above a glowing blue planet at sunrise, deep space, stars',
    camera: 'orbit', film: 'cine', palette: 'cosmic', lighting: 'moon', model: 'cine-2-5', aspect: '16:9', likes: '7.9k',
  },
  {
    id: 'whip-city',
    name: 'Whip City',
    category: 'Camera',
    prompt: 'A crowded Tokyo crosswalk at night, umbrellas and neon billboards, rain-slicked street',
    camera: 'whip-pan', film: 'cine', palette: 'neon', lighting: 'street', model: 'cine-2-5', aspect: '9:16', likes: '6.2k',
  },
  {
    id: 'dream-garden',
    name: 'Dream Garden',
    category: 'Cinematic',
    prompt: 'A field of giant glowing flowers under two moons, soft fog, fireflies, fantasy landscape',
    camera: 'dolly-in', film: 'dream', palette: 'cosmic', lighting: 'moon', model: 'dream-1', aspect: '16:9', likes: '4.8k',
  },
  {
    id: 'noir-alley',
    name: 'Noir Alley',
    category: 'Retro',
    prompt: 'A detective in a trench coat under a flickering lamp in a foggy alley, 1940s film noir',
    camera: 'dolly-in', film: 'noir', palette: 'noir', lighting: 'moon', model: 'cine-2-5', aspect: '4:3', likes: '3.9k',
  },
  {
    id: 'golden-portrait',
    name: 'Golden Portrait',
    category: 'Popular',
    prompt: 'Close-up portrait of a woman with freckles, golden hour light through leaves, shallow depth of field',
    camera: 'dolly-in', film: 'golden', palette: 'golden', lighting: 'golden', model: 'cine-2-5', aspect: '9:16', likes: '15.6k',
  },
  {
    id: 'temple-crane',
    name: 'Temple Rising',
    category: 'Cinematic',
    prompt: 'An ancient stone temple on a misty mountain ridge at sunrise, birds crossing the sky',
    camera: 'crane-up', film: 'cine', palette: 'ember', lighting: 'golden', model: 'cine-2-5', aspect: '16:9', likes: '5.5k',
  },
  {
    id: 'fpv-canyon',
    name: 'Canyon Dive',
    category: 'Camera',
    prompt: 'Flying low through a red rock canyon with a river below, sun flare, dust in the air',
    camera: 'fpv', film: 'digital', palette: 'desert', lighting: 'hard', model: 'motion-2', aspect: '16:9', likes: '6.6k',
  },
  {
    id: 'arctic-pulse',
    name: 'Arctic Pulse',
    category: 'Sci-Fi',
    prompt: 'A towering iceberg in dark arctic water under green aurora borealis, starry sky',
    camera: 'zoom-pulse', film: 'cold', palette: 'arctic', lighting: 'moon', model: 'cine-2-5', aspect: '16:9', likes: '4.1k',
  },
  {
    id: 'ember-dragon',
    name: 'Ember Throne',
    category: 'Cinematic',
    prompt: 'A dragon perched on an obsidian throne inside a volcano, glowing embers, epic fantasy',
    camera: 'orbit', film: 'cine', palette: 'ember', lighting: 'candle', model: 'dream-1', aspect: '16:9', likes: '9.0k',
  },
  {
    id: 'cyber-samurai',
    name: 'Cyber Samurai',
    category: 'Sci-Fi',
    prompt: 'A futuristic samurai standing in a rainy cyberpunk street, holographic signs, pink and cyan lights',
    camera: 'orbit', film: 'cine', palette: 'neon', lighting: 'neon', model: 'cine-2-5', aspect: '9:16', likes: '11.3k',
  },
  {
    id: 'coastal-drive',
    name: 'Golden Drive',
    category: 'Popular',
    prompt: 'A convertible on a coastal highway at sunset, ocean cliffs, golden light, cinematic wide shot',
    camera: 'pan-right', film: 'golden', palette: 'golden', lighting: 'golden', model: 'motion-2', aspect: '16:9', likes: '7.2k',
  },
];

export const CATEGORIES = ['Popular', 'Camera', 'Anime', 'Retro', 'Cinematic', 'Sci-Fi'];

// Community highlights reuse the seeded effect clips (no extra renders).
export const COMMUNITY = [
  { id: 'c1', title: 'Neon Rain', author: 'mika.moves', effect: 'neon-rain', views: '24.1K', likes: '1.2K' },
  { id: 'c2', title: 'Lunar Orbit', author: 'orbital.jo', effect: 'lunar-orbit', views: '18.7K', likes: '964' },
  { id: 'c3', title: 'Anime Dawn', author: 'sora.frames', effect: 'anime-dawn', views: '31.4K', likes: '2.1K' },
  { id: 'c4', title: 'Canyon Dive', author: 'fpv.kai', effect: 'fpv-canyon', views: '9.8K', likes: '512' },
  { id: 'c5', title: 'Golden Portrait', author: 'lena.light', effect: 'golden-portrait', views: '22.6K', likes: '1.5K' },
  { id: 'c6', title: 'Ember Throne', author: 'forge.wav', effect: 'ember-dragon', views: '14.2K', likes: '880' },
  { id: 'c7', title: 'VHS Summer', author: 'retro.rae', effect: 'vhs-summer', views: '11.9K', likes: '640' },
  { id: 'c8', title: 'Cyber Samurai', author: 'kuro.edit', effect: 'cyber-samurai', views: '27.3K', likes: '1.8K' },
];

export function listFind<T extends { id: string }>(list: T[], id: string): T | null {
  return list.find((x) => x.id === id) || null;
}
export function getModel(id: string) {
  return listFind(MODELS, id) || MODELS[0];
}
function opt<T extends { id: string }>(list: T[], id: string): T {
  return listFind(list, id) || list[0];
}

export function buildAiPrompt(prompt: string, g: Record<string, any> = {}) {
  const model = getModel(g.model);
  const film = opt(FILMS, g.film);
  const palette = opt(PALETTES, g.palette);
  const lighting = opt(LIGHTING, g.lighting);
  const parts = [String(prompt || '').trim() || 'a beautiful cinematic scene'];
  if (model.promptSuffix) parts.push(model.promptSuffix);
  if (lighting && lighting.prompt) parts.push(lighting.prompt);
  if (palette && palette.prompt) parts.push(palette.prompt);
  if (film && film.prompt) parts.push(film.prompt);
  parts.push('single frame, no text, no captions, no watermark, no borders');
  return parts.join(', ');
}
