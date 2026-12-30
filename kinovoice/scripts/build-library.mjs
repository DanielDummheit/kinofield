// Builds server/library.json: the 106 signature voices requested for Kinovoice.
// Each entry maps to a real Microsoft Edge neural speaker (server/voices.json).
// Run: node scripts/build-library.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engineVoices = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'voices.json'), 'utf8'));
const engineMap = new Map(engineVoices.map((v) => [v.id, v]));

// [id, name, category, gender, ageLabel, ageGroup, engineVoice, rate, pitch, volume, tags, description]
const M = 'male';
const F = 'female';
const A = 'age';
const C = 'character';
const X = 'creator';

const rows = [
  // ---------- 1. MALE VOICES ----------
  ['young-natural-male', 'Young Natural Male', M, 'Male', '18–25', 'young', 'en-US-AndrewNeural', 4, 0, 0, ['Natural', 'Relaxed', 'Conversational'], 'A twenty-something man with a light, slightly textured voice. He talks like a friend across a table: relaxed rhythm, small pitch moves and no showmanship.'],
  ['deep-male', 'Deep Male', M, 'Male', '30–45', 'adult', 'en-US-ChristopherNeural', -4, -14, 0, ['Deep', 'Warm', 'Powerful'], 'A full chest voice with a rich bass core. Calm, warm and strong, with slow starts and clear, grounded endings.'],
  ['young-deep-male', 'Young Deep Male', M, 'Male', '18–25', 'young', 'en-US-BrianNeural', -2, -10, 0, ['Low', 'Smooth', 'Husky'], 'Young energy riding on an unusually low voice. Smooth, a little husky, with a cool and easy delivery.'],
  ['mature-male', 'Mature Male', M, 'Male', '40–55', 'mature', 'en-GB-OliverNeural', -2, -6, 0, ['Mature', 'Controlled', 'Confident'], 'A settled, mature British voice. Measured pacing, warm authority and the confidence of someone who has told this story before.'],
  ['elderly-male', 'Elderly Male', M, 'Male', '65–85', 'senior', 'en-US-RogerNeural', -12, -4, -4, ['Aged', 'Dry', 'Raspy'], 'An old, dry voice with a soft fragility. The pace is slow, the tone is thin and every sentence feels lived in.'],
  ['friendly-male', 'Friendly Male', M, 'Male', '25–40', 'adult', 'en-IE-ConnorNeural', 2, 2, 2, ['Warm', 'Approachable', 'Smiling'], 'An Irish lilt with a smile behind it. Open, easy and welcoming, like a neighbour who is glad to see you.'],
  ['professional-male', 'Professional Male', M, 'Male', '30–45', 'adult', 'en-CA-LiamNeural', 0, -2, 4, ['Clear', 'Polished', 'Neutral'], 'Clean Canadian articulation and a tidy, even pace. Neutral, competent and pleasant, made for presentations and support calls.'],
  ['cinematic-narrator', 'Cinematic Narrator', M, 'Male', '35–55', 'mature', 'en-US-AndrewMultilingualNeural', -8, -8, 8, ['Dramatic', 'Deep', 'Epic'], 'A big-screen storyteller. Low, deliberate and dramatic, with weight on key words and space before the reveal.'],
  ['dark-narrator', 'Dark Narrator', M, 'Male', '30–50', 'mature', 'en-ZA-LukeNeural', -12, -9, -6, ['Dark', 'Slow', 'Mysterious'], 'A dark, unhurried South African voice that seems to come from the shadows. Long pauses, low tone, quiet menace.'],
  ['documentary-male', 'Documentary Male', M, 'Male', '35–55', 'mature', 'en-US-EricNeural', -4, -6, 2, ['Authoritative', 'Balanced', 'Informative'], 'A trusted documentary guide. Clear, grounded and balanced, with calm emphasis and a steady informative rhythm.'],
  ['podcast-male', 'Podcast Male', M, 'Male', '25–40', 'adult', 'en-SG-WayneNeural', 2, -2, 0, ['Conversational', 'Natural', 'Expressive'], 'A close-mic podcast host. Casual, curious and expressive, with natural pauses and the odd thoughtful slowdown.'],
  ['radio-host-male', 'Radio Host Male', M, 'Male', '25–45', 'adult', 'en-AU-WilliamMultilingualNeural', 8, 0, 8, ['Energetic', 'Bright', 'Broadcast'], 'A bright Australian radio voice that fills the room. Fast, clear and upbeat, with punchy starts and a smile in the tone.'],
  ['news-anchor-male', 'News Anchor Male', M, 'Male', '30–50', 'adult', 'en-US-SteffanNeural', 0, -3, 4, ['Precise', 'Neutral', 'Serious'], 'A studio news voice. Crisp consonants, neutral colour and a serious, even pace that makes every line sound verified.'],
  ['commercial-male', 'Commercial Male', M, 'Male', '25–40', 'adult', 'en-US-GuyNeural', 4, -2, 8, ['Persuasive', 'Confident', 'Engaging'], 'A confident ad voice with a lift on the sales line. Bright, driving and persuasive without sounding pushy.'],
  ['luxury-advert-male', 'Luxury Advert Male', M, 'Male', '30–50', 'mature', 'en-GB-OliverNeural', -8, -8, -2, ['Elegant', 'Deep', 'Sophisticated'], 'An elegant British baritone for premium brands. Slow, smooth and restrained, with crisp diction and quiet confidence.'],
  ['casual-male', 'Casual Male', M, 'Male', '18–30', 'young', 'en-NZ-MitchellNeural', 2, -1, 0, ['Relaxed', 'Everyday', 'Easygoing'], 'A laid-back New Zealand voice. Friendly, unforced and casual, as if he is telling you about his day.'],
  ['street-male', 'Street Male', M, 'Male', '18–30', 'young', 'en-NG-AbeoNeural', 4, -2, 2, ['Urban', 'Rough', 'Confident'], 'A streetwise Nigerian-English voice with a rolling rhythm. Cool, quick and a little rough around the edges.'],
  ['aggressive-male', 'Aggressive Male', M, 'Male', '25–45', 'adult', 'en-US-GuyNeural', 10, -2, 14, ['Loud', 'Sharp', 'Forceful'], 'A hard, loud delivery with clipped consonants and sudden force. Every line lands like a warning.'],
  ['calm-male', 'Calm Male', M, 'Male', '25–45', 'adult', 'en-TZ-ElimuNeural', -10, -4, -2, ['Soft', 'Slow', 'Reassuring'], 'A low, unhurried voice that slows the room down. Soft edges, steady breath and calm reassurance.'],
  ['emotional-male', 'Emotional Male', M, 'Male', '25–45', 'adult', 'en-US-AndrewNeural', -2, 2, 0, ['Expressive', 'Dynamic', 'Honest'], 'A heart-on-sleeve voice. Pitch rises and falls with the story, with honest cracks and natural emotional swings.'],
  ['whispering-male', 'Whispering Male', M, 'Male', '20–45', 'adult', 'en-US-BrianMultilingualNeural', -12, -4, -40, ['Breathy', 'Intimate', 'Quiet'], 'A quiet, close voice with air around the words. Slow, low and private, as if sharing a secret in a dark room.'],
  ['husky-male', 'Husky Male', M, 'Male', '25–45', 'adult', 'en-PH-JamesNeural', -6, -8, -2, ['Husky', 'Smoky', 'Textured'], 'A smoky, textured voice with a soft rasp. Cool and unhurried, rough in the low notes and smooth in the middle.'],
  ['smooth-male', 'Smooth Male', M, 'Male', '25–45', 'adult', 'en-US-BrianNeural', -2, -5, 0, ['Silky', 'Clean', 'Rounded'], 'A rounded, silky voice with no hard edges. Clean tone, even breaths and an easy, flowing rhythm.'],
  ['gravelly-male', 'Gravelly Male', M, 'Male', '35–60', 'mature', 'en-US-ChristopherNeural', -8, -12, -2, ['Coarse', 'Raspy', 'Deep'], 'A coarse, gravelly bass with a rough surface. Deep, heavy and slow, like tires on a gravel road.'],
  ['energetic-male', 'Energetic Male', M, 'Male', '20–40', 'young', 'en-KE-ChilembaNeural', 16, 4, 10, ['Fast', 'Bright', 'Expressive'], 'A fast, bright Kenyan-English voice that runs on momentum. High energy, big smiles and quick, lively phrasing.'],
  ['intelligent-male', 'Intelligent Male', M, 'Male', '30–55', 'mature', 'en-IN-PrabhatNeural', -4, -2, 0, ['Articulate', 'Measured', 'Thoughtful'], 'A precise Indian-English voice with a thoughtful pace. Clear, measured and quietly clever, with weight on every idea.'],
  ['romantic-male', 'Romantic Male', M, 'Male', '25–45', 'adult', 'en-CA-LiamNeural', -8, -3, -4, ['Gentle', 'Close', 'Warm'], 'A gentle, close-sounding voice with a warm glow. Soft pacing, tender drops and a calm, intimate tone.'],
  ['comedic-male', 'Comedic Male', M, 'Male', '20–40', 'young', 'en-US-RogerNeural', 8, 6, 4, ['Playful', 'Quirky', 'Animated'], 'A playful joker with bouncy timing. Quick ups and downs, exaggerated stress and a grin you can hear.'],
  ['villain-male', 'Villain Male', M, 'Male', '30–55', 'mature', 'en-HK-SamNeural', -10, -8, -4, ['Dark', 'Controlled', 'Threatening'], 'A cool, controlled voice with a quiet threat underneath. Low, deliberate and unnervingly calm.'],

  // ---------- 2. FEMALE VOICES ----------
  ['young-natural-female', 'Young Natural Female', F, 'Female', '18–25', 'young', 'en-US-AvaNeural', 2, 2, 0, ['Natural', 'Clear', 'Fresh'], 'A fresh, clear young voice. Bright without trying, with conversational rhythm and small, real pitch changes.'],
  ['soft-female', 'Soft Female', F, 'Female', '20–40', 'adult', 'en-US-MichelleNeural', -6, 2, -6, ['Gentle', 'Airy', 'Soothing'], 'A gentle, airy voice with soft edges. Slow, warm and soothing, made for calming words and quiet evenings.'],
  ['deep-female', 'Deep Female', F, 'Female', '30–50', 'mature', 'en-US-AvaMultilingualNeural', -6, -10, 0, ['Low', 'Rich', 'Mature'], 'A rich, low-register female voice. Warm, rounded and mature, with a smoky depth and steady pace.'],
  ['mature-female', 'Mature Female', F, 'Female', '40–60', 'mature', 'en-GB-HollieNeural', -4, -3, 0, ['Sophisticated', 'Warm', 'Controlled'], 'A composed British voice with grown-up warmth. Polished, steady and clear, with elegant phrasing.'],
  ['elderly-female', 'Elderly Female', F, 'Female', '65–85', 'senior', 'en-IE-EmilyNeural', -14, -4, -4, ['Aged', 'Gentle', 'Trembling'], 'An old, gentle voice with a slight fragility. Slow, soft and warm, with the feeling of a grandmother\'s kitchen.'],
  ['bright-female', 'Bright Female', F, 'Female', '18–35', 'young', 'en-US-JennyNeural', 8, 6, 4, ['High', 'Cheerful', 'Energetic'], 'A high, sunny voice that smiles through every line. Quick, cheerful and full of light.'],
  ['professional-female', 'Professional Female', F, 'Female', '25–45', 'adult', 'en-US-AriaNeural', -2, -1, 4, ['Polished', 'Articulate', 'Confident'], 'A polished, articulate voice with a confident lift. Clear consonants and a calm, capable pace.'],
  ['podcast-female', 'Podcast Female', F, 'Female', '22–40', 'adult', 'en-US-EmmaNeural', 2, 1, 0, ['Conversational', 'Natural', 'Expressive'], 'A natural chatty voice, close and personal. Relaxed, expressive and quick to laugh, like your favourite host.'],
  ['radio-host-female', 'Radio Host Female', F, 'Female', '25–45', 'adult', 'en-AU-NatashaNeural', 10, 4, 8, ['Lively', 'Clear', 'Broadcast'], 'A lively Australian radio voice with a bright punch. Clear, quick and friendly, built to cut through the noise.'],
  ['news-anchor-female', 'News Anchor Female', F, 'Female', '30–50', 'adult', 'en-CA-ClaraNeural', -2, -2, 4, ['Precise', 'Neutral', 'Authoritative'], 'A clear Canadian news voice. Neutral, serious and exact, with crisp starts and an even, trusted rhythm.'],
  ['documentary-female', 'Documentary Female', F, 'Female', '30–50', 'adult', 'en-IN-NeerjaNeural', -4, -2, 2, ['Elegant', 'Calm', 'Informative'], 'An elegant, informative voice with a steady pulse. Clear, unhurried and quietly fascinating.'],
  ['cinematic-female', 'Cinematic Female', F, 'Female', '25–45', 'adult', 'en-US-EmmaMultilingualNeural', -8, -1, 6, ['Emotional', 'Dramatic', 'Powerful'], 'A dramatic storyteller with a wide emotional reach. Big pauses, soft beginnings and soaring, filmic endings.'],
  ['luxury-female', 'Luxury Female', F, 'Female', '30–50', 'mature', 'en-SG-LunaNeural', -6, -2, -2, ['Smooth', 'Refined', 'Sophisticated'], 'A sleek, refined Singaporean-English voice. Smooth, quiet and elegant, with the calm of a luxury boutique.'],
  ['commercial-female', 'Commercial Female', F, 'Female', '25–40', 'adult', 'en-NG-EzinneNeural', 6, 3, 8, ['Persuasive', 'Bright', 'Engaging'], 'A bright, persuasive voice with a smile. Upbeat, clear and engaging, with a natural lift on the key benefit.'],
  ['friendly-female', 'Friendly Female', F, 'Female', '22–40', 'adult', 'en-KE-AsiliaNeural', 2, 2, 2, ['Welcoming', 'Warm', 'Approachable'], 'A warm Kenyan-English voice with an open, friendly tone. Easy, kind and welcoming, like a good friend at the door.'],
  ['confident-female', 'Confident Female', F, 'Female', '25–45', 'adult', 'en-ZA-LeahNeural', -2, -4, 6, ['Assertive', 'Strong', 'Clear'], 'A strong South African voice with firm, clear consonants. Assertive and composed, she says a thing once and means it.'],
  ['whispering-female', 'Whispering Female', F, 'Female', '20–45', 'adult', 'en-NZ-MollyNeural', -14, -2, -40, ['Breathy', 'Intimate', 'Soft'], 'A close, breathy whisper with air around every word. Slow, private and gentle, like a secret shared under a blanket.'],
  ['husky-female', 'Husky Female', F, 'Female', '25–45', 'adult', 'en-IN-NeerjaExpressiveNeural', -6, -8, -2, ['Raspy', 'Smoky', 'Textured'], 'A smoky, slightly raspy voice with a relaxed edge. Low, textured and effortlessly cool.'],
  ['smooth-female', 'Smooth Female', F, 'Female', '25–45', 'adult', 'en-PH-RosaNeural', -2, -4, 0, ['Silky', 'Clean', 'Rounded'], 'A silky, rounded voice with a clean finish. Soft edges, smooth phrasing and an easy flow.'],
  ['emotional-female', 'Emotional Female', F, 'Female', '22–45', 'adult', 'en-US-JennyNeural', -2, 2, 0, ['Expressive', 'Sensitive', 'Dynamic'], 'An open, sensitive voice that feels every line. Gentle swells, honest drops and quick, real emotion.'],
  ['romantic-female', 'Romantic Female', F, 'Female', '22–40', 'adult', 'en-US-AvaNeural', -8, -2, -4, ['Delicate', 'Warm', 'Intimate'], 'A delicate, warm voice with a soft glow. Slow, close and tender, made for quiet words and slow evenings.'],
  ['energetic-female', 'Energetic Female', F, 'Female', '18–35', 'young', 'en-TZ-ImaniNeural', 14, 6, 10, ['Fast', 'Enthusiastic', 'Lively'], 'A fast, lively Tanzanian-English voice that bursts with enthusiasm. Bright, bouncy and always in a hurry.'],
  ['mysterious-female', 'Mysterious Female', F, 'Female', '25–45', 'adult', 'en-HK-YanNeural', -12, -6, -8, ['Low', 'Airy', 'Secretive'], 'A low, airy voice that hides more than it tells. Slow, quiet and secretive, with cool pauses that hang in the air.'],
  ['elegant-female', 'Elegant Female', F, 'Female', '30–55', 'mature', 'en-GB-HollieNeural', -6, -3, 0, ['Graceful', 'Measured', 'Sophisticated'], 'A graceful, measured British voice with a soft finish. Every word placed with care and quiet polish.'],
  ['comedic-female', 'Comedic Female', F, 'Female', '20–40', 'young', 'en-US-EmmaNeural', 8, 5, 4, ['Playful', 'Animated', 'Expressive'], 'A bouncy, playful voice with quick comic timing. Bright jumps, cheeky pauses and a smile behind every line.'],
  ['storyteller-female', 'Storyteller Female', F, 'Female', '30–55', 'mature', 'en-IE-EmilyNeural', -8, 0, 2, ['Warm', 'Flowing', 'Immersive'], 'A warm Irish storyteller with a flowing rhythm. Expressive, gentle and immersive, she makes a simple line feel like a tale.'],
  ['animated-female', 'Animated Female', F, 'Female', '18–30', 'young', 'en-US-AnaNeural', 12, 8, 6, ['Exaggerated', 'Playful', 'Cartoonish'], 'A bouncy cartoon voice with big pitch jumps. Fast, funny and exaggerated, with a grin in every syllable.'],
  ['teen-female', 'Teen Female', F, 'Female', '15–19', 'teen', 'en-US-AnaNeural', 4, 4, 0, ['Youthful', 'Lively', 'Chatty'], 'A lively teenage voice, quick and casual. Bright, chatty and full of little sighs and smiles.'],
  ['asmr-female', 'ASMR Female', F, 'Female', '20–40', 'adult', 'en-US-MichelleNeural', -18, -2, -45, ['Soft', 'Intimate', 'Breath-Controlled'], 'An extremely soft, slow ASMR voice. Very quiet, close and careful, with long pauses and delicate breath control.'],

  // ---------- 3. AGE-BASED VOICES ----------
  ['little-boy', 'Little Boy', A, 'Male', '6–10', 'child', 'en-US-AnaNeural', 6, 10, 2, ['Childlike', 'High', 'Playful'], 'A small, bright boy\'s voice, curious and giggly. High, quick and playful, with the uneven rhythm of a child telling a big story.'],
  ['little-girl', 'Little Girl', A, 'Female', '5–10', 'child', 'en-US-AnaNeural', 4, 8, 2, ['Childlike', 'Sweet', 'Expressive'], 'A sweet little girl\'s voice, light and giggly. High and clear, with big curious ups and downs.'],
  ['teenage-boy', 'Teenage Boy', A, 'Male', '13–17', 'teen', 'en-US-AndrewNeural', 6, 8, 0, ['Adolescent', 'Youthful', 'Changing'], 'A teenage boy with a quick, cracking energy. Youthful, informal and a little unsure of his own volume.'],
  ['teenage-girl', 'Teenage Girl', A, 'Female', '13–17', 'teen', 'en-US-AnaNeural', 5, 6, 0, ['Youthful', 'Bright', 'Chatty'], 'A bright teenage girl\'s voice, quick and casual. Youthful, expressive and a little dramatic.'],
  ['young-adult-male', 'Young Adult Male', A, 'Male', '18–30', 'young', 'en-GB-OliverNeural', 2, -3, 0, ['Fresh', 'Natural', 'Adult'], 'A fresh British young-adult voice. Natural, clear and lightly confident, with an easy everyday rhythm.'],
  ['young-adult-female', 'Young Adult Female', A, 'Female', '18–30', 'young', 'en-US-EmmaNeural', 2, 2, 0, ['Bright', 'Natural', 'Adult'], 'A bright young-adult voice with a natural rhythm. Clear, friendly and relaxed, like a good colleague on a call.'],
  ['middle-aged-male', 'Middle-Aged Male', A, 'Male', '40–60', 'mature', 'en-US-EricNeural', -2, -6, 0, ['Mature', 'Balanced', 'Steady'], 'A balanced, steady middle-aged voice. Calm, mature and grounded, with the even tone of long experience.'],
  ['middle-aged-female', 'Middle-Aged Female', A, 'Female', '40–60', 'mature', 'en-US-MichelleNeural', -4, -2, 0, ['Mature', 'Stable', 'Warm'], 'A stable, warm middle-aged voice. Mature, kind and unhurried, with a soft steady centre.'],
  ['grandfather', 'Grandfather', A, 'Male', '65–85', 'senior', 'en-US-RogerNeural', -14, -6, -4, ['Low', 'Aged', 'Shaky'], 'A low, aged grandfather voice. Slow and slightly shaky, warm at the edges and full of old stories.'],
  ['grandmother', 'Grandmother', A, 'Female', '65–85', 'senior', 'en-GB-HollieNeural', -14, -4, -4, ['Soft', 'Aged', 'Affectionate'], 'A soft, aged grandmother voice. Gentle, affectionate and slow, with a small musical lift on the kind words.'],
  ['ancient-wizard', 'Ancient Wizard', A, 'Male', '200+', 'senior', 'en-US-ChristopherNeural', -16, -14, -6, ['Ancient', 'Rough', 'Mystical'], 'A very old, rough, mystical voice. Deep, slow and gravelly, with long pauses and a whisper of magic in the low notes.'],
  ['elderly-storyteller', 'Elderly Storyteller', A, 'Male', '65–85', 'senior', 'en-IE-ConnorNeural', -12, -4, -2, ['Slow', 'Expressive', 'Nostalgic'], 'A slow, nostalgic Irish voice. Warm and reflective, with soft pauses, gentle rises and the rhythm of an old tale.'],

  // ---------- 4. CHARACTER AND FICTIONAL VOICES ----------
  ['evil-villain', 'Evil Villain', C, 'Male', '30–55', 'mature', 'en-GB-OliverNeural', -12, -10, -4, ['Deep', 'Intimidating', 'Controlled'], 'A deep, velvety British villain. Quiet, slow and controlled, with a smile that never reaches the eyes.'],
  ['mad-scientist', 'Mad Scientist', C, 'Male', '35–60', 'mature', 'en-US-RogerNeural', 12, 10, 6, ['Eccentric', 'Unstable', 'Animated'], 'A twitchy, eccentric voice that jumps between whispers and excited bursts. Unstable rhythm, strange stresses, wild energy.'],
  ['robot', 'Robot', C, 'Male', 'Ageless', 'ageless', 'en-US-SteffanNeural', -2, -6, 2, ['Mechanical', 'Precise', 'Synthetic'], 'A flat, precise, mechanical delivery. Even spacing, clipped endings and no emotion, like a machine reading a status report.'],
  ['ai-assistant', 'AI Assistant', C, 'Female', 'Ageless', 'ageless', 'en-US-JennyNeural', 0, -1, 0, ['Clean', 'Neutral', 'Composed'], 'A clean, calm, composed assistant. Neutral, friendly and precise, with short even phrases and no drama.'],
  ['android', 'Android', C, 'Female', 'Ageless', 'ageless', 'en-US-AriaNeural', -2, -4, 0, ['Human-like', 'Subtle', 'Synthetic'], 'Almost human, but not quite. Smooth and polite, with slightly too-even pacing and faintly flat emotional colour.'],
  ['alien', 'Alien', C, 'Male', 'Ageless', 'ageless', 'en-US-AndrewMultilingualNeural', -8, 6, -4, ['Strange', 'Resonant', 'Unfamiliar'], 'An unfamiliar voice with an odd, singing rhythm. Pitching around the beat, with pauses in unexpected places.'],
  ['ghost', 'Ghost', C, 'Female', 'Ageless', 'ageless', 'en-US-MichelleNeural', -18, -2, -20, ['Airy', 'Distant', 'Haunting'], 'A faint, airy voice from far away. Slow, thin and haunting, with long empty pauses and a cold, quiet tone.'],
  ['demon', 'Demon', C, 'Male', 'Ageless', 'ageless', 'en-US-ChristopherNeural', -14, -16, 4, ['Dark', 'Distorted', 'Deep'], 'A low, growling presence. Slow, heavy and dark, with a rough edge that feels too big for the room.'],
  ['angel', 'Angel', C, 'Female', 'Ageless', 'ageless', 'en-US-AvaNeural', -8, 6, -4, ['Soft', 'Clear', 'Ethereal'], 'A soft, clear, floating voice. Gentle and pure, with slow, light phrasing that seems to come from above.'],
  ['giant', 'Giant', C, 'Male', 'Ageless', 'ageless', 'en-US-ChristopherNeural', -20, -20, 12, ['Enormous', 'Deep', 'Slow'], 'An enormous, slow, rumbling voice. Very deep and powerful, with heavy spacing between phrases.'],
  ['goblin', 'Goblin', C, 'Male', 'Ageless', 'ageless', 'en-US-RogerNeural', 16, 16, 6, ['Nasal', 'Raspy', 'Hyperactive'], 'A fast, nasal, raspy chatter. High, twitchy and hyperactive, with abrupt stops and a giggle in the voice.'],
  ['witch', 'Witch', C, 'Female', 'Ageless', 'ageless', 'en-GB-HollieNeural', -10, 2, 2, ['Scratchy', 'Theatrical', 'Mysterious'], 'A theatrical, slightly scratchy British voice. Sweet then sharp, with a strange rhythm and a knowing laugh behind it.'],
  ['pirate', 'Pirate', C, 'Male', 'Ageless', 'ageless', 'en-IE-ConnorNeural', 8, -4, 12, ['Rough', 'Loud', 'Adventurous'], 'A rough, loud, cheerful sea voice with a rolling Irish rhythm. Big, bold and adventurous, made for tall tales.'],
  ['medieval-knight', 'Medieval Knight', C, 'Male', 'Ageless', 'ageless', 'en-GB-OliverNeural', -4, -6, 8, ['Commanding', 'Formal', 'Heroic'], 'A formal, commanding British voice. Strong, clear and heroic, with crisp, ceremonial delivery.'],
  ['fantasy-king', 'Fantasy King', C, 'Male', 'Ageless', 'ageless', 'en-US-ChristopherNeural', -14, -14, 8, ['Majestic', 'Commanding', 'Resonant'], 'A majestic, commanding king. Very deep and resonant, with slow, ceremonial weight and absolute certainty.'],
  ['fantasy-queen', 'Fantasy Queen', C, 'Female', 'Ageless', 'ageless', 'en-US-AvaMultilingualNeural', -8, -6, 6, ['Regal', 'Majestic', 'Authoritative'], 'A regal queen. Clear, cool and commanding, with elegant pacing and a voice that expects to be obeyed.'],
  ['cartoon-boy', 'Cartoon Boy', C, 'Male', 'Child', 'child', 'en-US-AnaNeural', 14, 14, 6, ['Exaggerated', 'Energetic', 'Youthful'], 'A hyper cartoon kid. High, fast and exaggerated, with wild pitch jumps and silly timing.'],
  ['cartoon-girl', 'Cartoon Girl', C, 'Female', 'Child', 'child', 'en-US-AnaNeural', 10, 12, 6, ['Bright', 'Expressive', 'Playful'], 'A bright cartoon girl with bouncy energy. Sweet, quick and playful, with big expressive leaps.'],
  ['funny-creature', 'Funny Creature', C, 'Male', 'Ageless', 'ageless', 'en-US-AnaNeural', 18, 18, 8, ['Squeaky', 'Weird', 'Comedic'], 'A squeaky, wobbly little creature. High, fast and odd, with sudden squeaks and a comic wobble.'],
  ['monster', 'Monster', C, 'Male', 'Ageless', 'ageless', 'en-US-ChristopherNeural', -16, -18, 10, ['Growling', 'Rough', 'Low'], 'A low, rough, growling voice. Slow, heavy and animal, with a gravelly rumble under every word.'],

  // ---------- 5. SOCIAL MEDIA AND CONTENT CREATOR VOICES ----------
  ['tiktok-male-narrator', 'TikTok Male Narrator', X, 'Male', '18–30', 'young', 'en-SG-WayneNeural', 14, 2, 6, ['Fast', 'Engaging', 'Conversational'], 'A fast, hook-first voice with a bright lift. Casual, curious and built to stop the scroll.'],
  ['tiktok-female-narrator', 'TikTok Female Narrator', X, 'Female', '18–30', 'young', 'en-US-JennyNeural', 14, 5, 8, ['Expressive', 'Bright', 'Attention-Grabbing'], 'A bright, fast, expressive voice with big emphasis. Playful and punchy, it grabs attention from the first word.'],
  ['youtube-documentary-narrator', 'YouTube Documentary Narrator', X, 'Male', '35–55', 'mature', 'en-US-SteffanNeural', -6, -8, 4, ['Deep', 'Clear', 'Immersive'], 'A deep, clear, immersive documentary voice. Calm authority, clean phrasing and a steady, cinematic pace.'],
  ['youtube-storytime-male', 'YouTube Storytime Male', X, 'Male', '22–40', 'adult', 'en-US-BrianNeural', 2, -1, 0, ['Natural', 'Emotional', 'Casual'], 'A casual, emotional storyteller with a friendly tone. Relaxed, honest and quick to laugh at his own tale.'],
  ['youtube-storytime-female', 'YouTube Storytime Female', X, 'Female', '22–40', 'adult', 'en-KE-AsiliaNeural', 2, 2, 0, ['Expressive', 'Friendly', 'Conversational'], 'A friendly, expressive Kenyan-English voice. Warm and casual, she tells stories like she is sharing them with a close friend.'],
  ['viral-facts-narrator', 'Viral Facts Narrator', X, 'Male', '22–40', 'adult', 'en-US-RogerNeural', 14, 3, 6, ['Fast', 'Clear', 'Energetic'], 'A rapid-fire facts voice with clean punchy beats. Bright, clear and excited by every new detail.'],
  ['reddit-story-narrator', 'Reddit Story Narrator', X, 'Male', '20–40', 'adult', 'en-CA-LiamNeural', 4, -2, 0, ['Relaxed', 'Natural', 'Expressive'], 'A relaxed, natural Canadian voice with a wry edge. Conversational and slightly amused, with easy pauses and honest reactions.'],
  ['crime-story-narrator', 'Crime Story Narrator', X, 'Male', '30–55', 'mature', 'en-ZA-LukeNeural', -10, -8, -2, ['Deep', 'Suspenseful', 'Controlled'], 'A deep, controlled South African voice that tightens slowly. Low, deliberate and suspenseful, with cold pauses before the turn.'],
  ['horror-story-narrator', 'Horror Story Narrator', X, 'Male', '30–55', 'mature', 'en-GB-OliverNeural', -14, -5, -8, ['Dark', 'Quiet', 'Tense'], 'A quiet, tense, dark British voice. Slow, close and unsettling, with long pauses that feel like something is behind you.'],
  ['motivational-speaker', 'Motivational Speaker', X, 'Male', '30–50', 'adult', 'en-KE-ChilembaNeural', 8, -2, 12, ['Powerful', 'Energetic', 'Inspiring'], 'A powerful, rising voice that builds to a rally cry. Big energy, strong stresses and inspiring conviction.'],
  ['gaming-streamer', 'Gaming Streamer', X, 'Male', '18–30', 'young', 'en-TZ-ElimuNeural', 12, 5, 6, ['Spontaneous', 'Excited', 'Emotional'], 'A spontaneous gamer voice that reacts before it thinks. Excited, loud and funny, with sudden yells and quick laughs.'],
  ['gaming-commentator', 'Gaming Commentator', X, 'Male', '20–40', 'adult', 'en-US-GuyNeural', 16, 5, 10, ['Energetic', 'Reactive', 'Fast'], 'A fast, reactive commentator. Sharp, loud and quick, with sudden rises and driving play-by-play energy.'],
  ['meme-voice', 'Meme Voice', X, 'Male', '18–35', 'young', 'en-AU-WilliamMultilingualNeural', 10, 8, 6, ['Exaggerated', 'Comedic', 'Expressive'], 'A silly, exaggerated meme voice. Bouncy, sarcastic and loud, with dramatic pauses and cartoon energy.'],
  ['news-commentary', 'News Commentary', X, 'Male', '30–55', 'adult', 'en-US-SteffanNeural', 2, -2, 4, ['Confident', 'Direct', 'Informative'], 'A confident, direct voice with a clear opinion. Bold, informative and steady, with firm stress on every point.'],
  ['luxury-lifestyle-narrator', 'Luxury Lifestyle Narrator', X, 'Female', '25–45', 'adult', 'en-SG-LunaNeural', -8, -2, -4, ['Smooth', 'Calm', 'Sophisticated'], 'A smooth, calm voice with quiet money energy. Slow, refined and effortless, over soft images of a better life.'],
  ['history-narrator', 'History Narrator', X, 'Male', '35–60', 'mature', 'en-IN-PrabhatNeural', -6, -5, 2, ['Authoritative', 'Measured', 'Informative'], 'An authoritative, measured voice with a sense of time. Clear, calm and factual, with weight on dates and turning points.'],
];

const ACCENT_BY_LOCALE = {
  'en-US': 'American English',
  'en-GB': 'British English',
  'en-AU': 'Australian English',
  'en-IE': 'Irish English',
  'en-CA': 'Canadian English',
  'en-KE': 'Kenyan English',
  'en-NG': 'Nigerian English',
  'en-NZ': 'New Zealand English',
  'en-PH': 'Philippine English',
  'en-SG': 'Singapore English',
  'en-TZ': 'Tanzanian English',
  'en-ZA': 'South African English',
  'en-IN': 'Indian English',
  'en-HK': 'Hong Kong English',
};

const seen = new Set();
const library = [];
const problems = [];
const used = new Map();

rows.forEach((row, idx) => {
  const [id, name, category, gender, age, ageGroup, voiceId, rate, pitch, volume, tags, description] = row;
  if (seen.has(id)) problems.push(`duplicate id ${id}`);
  seen.add(id);
  const ev = engineMap.get(voiceId);
  if (!ev) problems.push(`${id}: unknown engine voice ${voiceId}`);
  else {
    const childVoice = voiceId === 'en-US-AnaNeural' && ['little-boy', 'cartoon-boy', 'funny-creature'].includes(id);
    if (ev.gender !== gender && !childVoice) problems.push(`${id}: gender ${gender} does not match ${voiceId} (${ev.gender})`);
    if (ev.locale !== 'en-US' && !ACCENT_BY_LOCALE[ev.locale]) problems.push(`${id}: no accent label for ${ev.locale}`);
  }
  used.set(voiceId, (used.get(voiceId) || 0) + 1);
  library.push({
    id,
    name,
    category,
    gender,
    age,
    ageGroup,
    description,
    tags,
    engineVoice: voiceId,
    locale: ev?.locale || 'en-US',
    accent: ACCENT_BY_LOCALE[ev?.locale] || ev?.localeName || 'English',
    speaker: ev?.name || voiceId,
    prosody: { rate, pitch, volume },
    order: idx + 1,
  });
});

const englishVoices = engineVoices.filter((v) => v.locale.startsWith('en-')).map((v) => v.id);
const unused = englishVoices.filter((id) => !used.has(id));
if (problems.length) {
  console.error('PROBLEMS:\n' + problems.join('\n'));
  process.exit(1);
}
fs.writeFileSync(path.join(ROOT, 'server', 'library.json'), JSON.stringify(library, null, 2) + '\n');
console.log(`library.json written: ${library.length} voices`);
console.log(`English engine voices: ${englishVoices.length}, used: ${used.size}, unused: ${unused.join(', ') || 'none'}`);
const byCat = {};
for (const v of library) byCat[v.category] = (byCat[v.category] || 0) + 1;
console.log('categories:', byCat);
console.log('speakers used more than once:', [...used.entries()].filter(([, n]) => n > 1).map(([id, n]) => `${id}×${n}`).join(', '));
