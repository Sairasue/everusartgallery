/* =====================================================================
   data.js — the artworks shown on the website AND inside the 3D museum.
   Both app.js (main website) and museum.js (3D museum) read from here,
   so editing or adding an artwork updates both places.

   HOW TO ADD YOUR PHOTOS (no coding needed):
     Paintings   -> images/paintings/painting01.jpg ... painting14.jpg
     Sculptures  -> images/sculptures/sculpture01.jpg ... sculpture15.jpg
     3D statues  -> models/statue01.glb ... statue15.glb   (optional, for the 3D museum)
   .jpg, .jpeg, .png and .webp all work: just keep the same number in the name.

   Then change the titles / artists / descriptions below to match your photos.
   ===================================================================== */
import { CONFIG } from './config.js';

/* The four walls of the 3D Paintings Hall.
   Every painting belongs to one of them (5 + 3 + 3 + 3 by default). */
export const PAINT_WALLS = {
  'painting-wall': 'THE PAINTING WALL',
  impressionist: 'IMPRESSIONIST WALL',
  modern: 'MODERN ART WALL',
  classical: 'CLASSICAL WALL',
};

const pad = (n) => String(n).padStart(2, '0');

/* ---------------------------------------------------------------------
   GALLERY 1 — PAINTINGS HALL (14 paintings)
   p(number, wall, title, artist, year, description)
   Photos 01-05 = The Painting Wall, 06-08 = Impressionist Wall,
   09-11 = Modern Art Wall, 12-14 = Classical Wall.
   --------------------------------------------------------------------- */
const p = (n, category, title, artist = 'EVERUS Collection', year = '', desc = '', more = '') => ({
  id: `painting${pad(n)}`, type: 'painting', category, title, artist, year, desc, more,
  image: `images/paintings/painting${pad(n)}.jpg`, source: 'base',
});

/* desc = the short description, more = the longer text shown by the "Read more" button.
   Written from general knowledge: please double-check the facts before you submit. */
export const BASE_PAINTINGS = [
  // ---- The Painting Wall (5) ----
  p(1, 'painting-wall', 'The Great Wave off Kanagawa', 'Katsushika Hokusai', 'c. 1831',
    'A towering wave curls over fishing boats while Mount Fuji sits small in the distance.',
    'The Great Wave off Kanagawa is a Japanese woodblock print by Katsushika Hokusai, made around 1831 as part of his series Thirty-six Views of Mount Fuji. It shows an enormous wave about to crash over boats, with Mount Fuji small in the background. It is one of the most famous works of Japanese ukiyo-e art and has influenced artists around the world.'),
  p(2, 'painting-wall', 'The Starry Night', 'Vincent van Gogh', '1889',
    'A swirling night sky over a quiet village, painted partly from memory and imagination.',
    "The Starry Night is an oil painting by Vincent van Gogh, painted in June 1889 while he was staying at an asylum in Saint-Rémy-de-Provence, in the south of France. The swirling sky was inspired by the view from his window just before sunrise, but the village below was painted from imagination. The painting has been in the Museum of Modern Art in New York since 1941."),
  p(3, 'painting-wall', 'Girl with a Pearl Earring', 'Johannes Vermeer', 'c. 1665',
    'A girl in a blue and yellow turban glances over her shoulder.',
    'Girl with a Pearl Earring is an oil painting by the Dutch artist Johannes Vermeer, made around 1665. It is a tronie, a study of a face rather than a portrait of a particular person, and shows a girl in a blue and yellow turban looking over her shoulder. It is in the Mauritshuis in The Hague, in the Netherlands.'),
  p(4, 'painting-wall', 'The Persistence of Memory', 'Salvador Dalí', '1931',
    'Soft, melting watches drape over a quiet, dreamlike landscape.',
    'The Persistence of Memory is a Surrealist oil painting by Salvador Dalí, painted in 1931. It shows soft, melting pocket watches in a still, dreamlike landscape, and it is often read as a comment on how flexible our sense of time can feel. The painting is in the Museum of Modern Art in New York.'),
  p(5, 'painting-wall', 'The Kiss', 'Gustav Klimt', '1907–1908',
    'Two lovers wrapped in golden patterns embrace in Klimt\'s most famous painting.',
    'The Kiss is an oil painting with gold leaf by the Austrian artist Gustav Klimt, painted in 1907–1908 during his so-called Golden Period. It shows a couple embracing, their bodies covered in glittering patterns. The painting is in the Belvedere museum in Vienna.'),

  // ---- Impressionist Wall (3) ----
  p(6, 'impressionist', 'Self-Portrait with Death Playing the Fiddle', 'Arnold Böcklin', '1872',
    'The artist pauses to listen as Death plays a fiddle at his shoulder.',
    'Self-Portrait with Death Playing the Fiddle is an oil painting by the Swiss Symbolist artist Arnold Böcklin, painted in 1872. The artist stands at his easel, listening, while a skeleton representing Death plays the fiddle close to his ear. It is in the Alte Nationalgalerie in Berlin.'),
  p(7, 'impressionist', 'Mona Lisa', 'Leonardo da Vinci', 'c. 1503–1519',
    "Leonardo's portrait of a woman with a famously mysterious smile.",
    'The Mona Lisa is an oil painting on a poplar wood panel by Leonardo da Vinci, painted between about 1503 and 1519. It is a portrait of Lisa Gherardini, the wife of a Florentine merchant, and is admired for its soft shading and the sitter\'s mysterious expression. It hangs in the Louvre in Paris and is one of the most visited artworks in the world.'),
  p(8, 'impressionist', 'Napoleon Crossing the Alps', 'Jacques-Louis David', '1801',
    'Napoleon, calm on a rearing horse, leads his army over the Alps.',
    'Napoleon Crossing the Alps is an oil painting by the French artist Jacques-Louis David, first painted in 1801. It shows Napoleon Bonaparte on a rearing horse, pointing the way as his army crosses the Great St Bernard Pass in 1800. In reality Napoleon crossed the pass on a mule, so the painting presents him as a heroic leader. David painted five versions of it.'),

  // ---- Modern Art Wall (3) ----
  p(9, 'modern', 'Stańczyk', 'Jan Matejko', '1862',
    'A court jester sits lost in thought while a royal ball goes on behind him.',
    'Stańczyk is an oil painting by the Polish artist Jan Matejko, painted in 1862. It shows the court jester Stańczyk sitting alone and troubled while a royal ball carries on behind him, after news that the city of Smolensk had been lost. The painting is in the National Museum in Warsaw.'),
  // Golden Reverie and Scarlet Canopy: add the artist, year and descriptions here.
  p(10, 'modern', 'Golden Reverie'),
  p(11, 'modern', 'Scarlet Canopy'),

  // ---- Classical Wall (3) ----
  p(12, 'classical', 'Impression, Sunrise', 'Claude Monet', '1872',
    'The hazy harbour of Le Havre at dawn, the painting that gave Impressionism its name.',
    'Impression, Sunrise is an oil painting by Claude Monet, painted in 1872. It shows the port of Le Havre in France at dawn, with small boats on the water and a glowing orange sun reflected in it. When it was shown in 1874, a critic mocked its title, and the word "Impressionists" stuck as the name of the whole art movement. The painting is in the Musée Marmottan Monet in Paris.'),
  p(13, 'classical', 'Liberty Leading the People', 'Eugène Delacroix', '1830',
    'Liberty, holding the French flag, leads a crowd over a barricade during the July Revolution.',
    'Liberty Leading the People is an oil painting by the French Romantic artist Eugène Delacroix, painted in 1830. It commemorates the July Revolution of that year and shows Liberty, a woman holding the French tricolour flag, leading people from different walks of life over a barricade. The painting is in the Louvre in Paris.'),
  p(14, 'classical', 'The Night Watch', 'Rembrandt van Rijn', '1642',
    "Rembrandt's huge group portrait of a militia company stepping out of the shadows.",
    'The Night Watch is a large oil painting by the Dutch artist Rembrandt van Rijn, completed in 1642. It is a group portrait of a militia company led by Captain Frans Banninck Cocq, shown in lively motion with dramatic light and shadow. The painting is in the Rijksmuseum in Amsterdam, and its popular name comes from a darkened varnish that once made the scene look like night.'),
];

/* ---------------------------------------------------------------------
   GALLERY 2 — SCULPTURES HALL (15 sculptures)
   s(number, title, artist/date line, short description, long description, extras)
   These titles and descriptions are suggestions written from general
   knowledge. Change them to match your own photos and double-check the facts.
   extras (optional): height, pedestal, rotY, tilt (see museum.js) and credit
   (the author of the 3D model).
   --------------------------------------------------------------------- */
const s = (n, title, meta, desc, more, extra = {}) => ({
  id: `sculpture${pad(n)}`, type: 'sculpture', title, meta, artist: '', year: '', desc, more, credit: '',
  image: `images/sculptures/sculpture${pad(n)}.jpg`, model: `models/statue${pad(n)}.glb`, source: 'base', ...extra,
});

export const BASE_SCULPTURES = [
  s(1, 'David', 'MICHELANGELO · 1501–1504',
    "Michelangelo's marble hero, shown ready for battle and a symbol of Florence.",
    "David is a marble sculpture by Michelangelo, carved between 1501 and 1504 from a single block of Carrara marble. Standing about 5 metres tall, it shows the biblical hero David before his battle with Goliath. Made for Florence, it became a symbol of the Florentine Republic and is now in the Galleria dell'Accademia in Florence.",
    { height: 3.4 }),
  s(2, 'Venus de Milo', 'ALEXANDROS OF ANTIOCH (ATTRIB.) · C. 150–125 BC',
    'A famous Hellenistic statue of Aphrodite, celebrated even without her arms.',
    'The Venus de Milo is an ancient Greek marble statue of Aphrodite, goddess of love, made around 150–125 BC and attributed to the sculptor Alexandros of Antioch. It was found on the island of Milos in 1820 and is now in the Louvre in Paris. Its missing arms remain a mystery and are part of its fame.'),
  s(3, 'Winged Victory of Samothrace', 'HELLENISTIC GREEK · C. 190 BC',
    'A goddess of victory alighting on the prow of a ship, carved in the Hellenistic age.',
    'The Winged Victory of Samothrace, also called the Nike of Samothrace, is a Hellenistic marble sculpture of the Greek goddess of victory, made around 190 BC. It was discovered on the island of Samothrace in 1863. It is missing its head and arms, and since 1884 it has stood at the top of the Daru staircase in the Louvre.'),
  s(4, 'The Thinker', 'AUGUSTE RODIN · CONCEIVED C. 1880',
    "Rodin's seated figure lost in deep thought, first imagined for The Gates of Hell.",
    "The Thinker is a bronze sculpture by Auguste Rodin. He first conceived it around 1880 as the figure sitting above The Gates of Hell, his portal inspired by Dante's Divine Comedy, and it was originally called The Poet. The larger version was exhibited in 1904, and many casts now stand in museums and public places around the world."),
  s(5, 'Discobolus', 'MYRON OF ELEUTHERAE · C. 460–450 BC',
    'An athlete caught at the instant before he hurls the discus.',
    'The Discobolus (or Discus Thrower) by Myron of Eleutherae is an early Classical Greek sculpture from around 460–450 BC depicting an athlete poised to throw a discus. Although the original bronze work is lost, it survives through several Roman marble and bronze copies.'),
  s(6, 'Laocoön and His Sons', 'AGESANDER, ATHENODOROS & POLYDOROS OF RHODES',
    'A Trojan priest and his sons struggle against sea serpents in a dramatic marble group.',
    'Laocoön and His Sons, also known as the Laocoön Group, is an ancient marble sculpture attributed to the sculptors Agesander, Athenodoros and Polydorus of Rhodes. It shows the Trojan priest Laocoön and his two sons being attacked by sea serpents. The Roman writer Pliny the Elder described it in the 1st century AD. It was rediscovered in Rome in 1506 and is now in the Vatican Museums.'),
  s(7, 'Apollo Belvedere', 'ROMAN COPY OF A GREEK ORIGINAL',
    'A famous Roman copy of a Greek bronze of the god Apollo, long seen as the ideal of beauty.',
    'The Apollo Belvedere is a marble statue of the god Apollo, a Roman copy of a lost Greek bronze usually attributed to the sculptor Leochares and dated to the 4th century BC. It was rediscovered in Italy in the late 15th century, and from the early 16th century it stood in the Belvedere courtyard of the Vatican, which gave it its name. For centuries it was held up as the model of ideal male beauty.'),
  s(8, 'Pietà', 'MICHELANGELO · 1498–1499',
    "Mary cradles the body of Jesus in Michelangelo's early masterpiece.",
    "The Pietà is a marble sculpture by Michelangelo, finished in 1498–1499 when he was in his early twenties. It shows the Virgin Mary holding the body of Jesus after the Crucifixion. It is the only work that Michelangelo signed, and it is displayed in St. Peter's Basilica in Vatican City."),
  s(9, 'Apollo and Daphne', 'GIAN LORENZO BERNINI · 1622–1625',
    'Bernini freezes the moment a nymph turns into a laurel tree.',
    "Apollo and Daphne is a Baroque marble sculpture by Gian Lorenzo Bernini, carved between 1622 and 1625 and now in the Galleria Borghese in Rome. It illustrates a story from Ovid's Metamorphoses, in which the nymph Daphne begins to turn into a laurel tree to escape the god Apollo."),
  s(10, 'Perseus with the Head of Medusa', 'BENVENUTO CELLINI · 1545–1554',
    'The hero Perseus holds up the severed head of Medusa in this Renaissance bronze.',
    "Perseus with the Head of Medusa is a bronze sculpture by the Florentine artist Benvenuto Cellini, made between 1545 and 1554 for Cosimo I de' Medici. It shows the Greek hero holding the head of the Gorgon Medusa after beheading her. It has stood in the Loggia dei Lanzi in Florence since 1554."),
  s(11, 'The Kiss', 'AUGUSTE RODIN · 1882',
    "Two lovers from Dante's Divine Comedy share a kiss, carved by Rodin.",
    "The Kiss is a marble sculpture by Auguste Rodin, first conceived in 1882. It shows Paolo and Francesca, the lovers from Dante's Divine Comedy, and was originally planned as part of The Gates of Hell before Rodin made it a separate work. Several marble versions exist, including one in the Musée Rodin in Paris."),
  s(12, 'Augustus of Prima Porta', 'ROMAN · 1ST CENTURY AD',
    'The first Roman emperor, shown as a commander addressing his troops.',
    'The Augustus of Prima Porta is a marble statue of Augustus, the first Roman emperor, probably a copy of a bronze original made around 20 BC. It was found in 1863 at the villa of Livia at Prima Porta, near Rome, and is now in the Vatican Museums. The scenes on its breastplate celebrate his diplomatic victory over the Parthians.'),
  s(13, 'The Dying Gaul', 'ROMAN COPY OF A HELLENISTIC ORIGINAL',
    'A wounded Gaulish warrior sinks to the ground, shown with dignity.',
    'The Dying Gaul is a Roman marble copy of a lost Hellenistic bronze. The original was probably made in the late 3rd century BC for the kingdom of Pergamon to celebrate its victories over the Gauls. The statue shows a wounded warrior with a torc around his neck, and the marble copy is in the Capitoline Museums in Rome.'),
  s(14, 'Bust of Nefertiti', 'THUTMOSE · C. 1345 BC',
    'A painted portrait of the Egyptian queen, among the most famous works of ancient Egypt.',
    'The Bust of Nefertiti is a painted limestone and stucco portrait of the Egyptian queen, made around 1345 BC and attributed to the sculptor Thutmose. It was found in 1912 at Amarna by a German expedition led by Ludwig Borchardt and is now in the Neues Museum in Berlin.',
    { height: 0.8, pedestal: 1.9 }),
  s(15, 'Aphrodite of Knidos', 'AFTER PRAXITELES · ROMAN COPY',
    'One of the first life-size nude statues of a woman in Greek art.',
    'The Aphrodite of Knidos was a marble statue by the Greek sculptor Praxiteles, made around 350 BC. It was one of the first monumental nude statues of a woman in Greek art, and it became a famous attraction at Knidos. The original is lost, but it survives through many Roman copies.'),
];

/* ---------------------------------------------------------------------
   Small helpers used by both the website and the 3D museum
   --------------------------------------------------------------------- */

/* The "artist · year" line under an artwork's title. */
export const metaOf = (a) => a.meta || [a.artist, a.year].filter(Boolean).join(' · ');

/* If a photo is missing as .jpg, also try .jpeg / .png / .webp with the same
   name, so you can simply drop your photos into the folder. */
export function imageCandidates(url) {
  if (!url) return [];
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return [url];
  const m = url.match(/^(.*)\.[a-z0-9]+$/i);
  if (!m) return [url];
  const others = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'].map((e) => `${m[1]}.${e}`);
  return [url, ...others.filter((u) => u !== url)];
}

/* ---------------------------------------------------------------------
   Approved uploads (Supabase). Everything below only runs when you have
   pasted your Supabase keys into config.js.
   --------------------------------------------------------------------- */
export const supabaseReady = () => Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);

export const authHeaders = () => ({
  apikey: CONFIG.supabaseAnonKey,
  Authorization: `Bearer ${CONFIG.supabaseAnonKey}`,
});

export const publicUrl = (path) => `${CONFIG.supabaseUrl}/storage/v1/object/public/${CONFIG.bucket}/${path}`;

/* Returns { paintings, sculptures, remote, uploads }.
   The built-in artworks come first; approved uploads are added after them,
   so the website and the 3D halls grow as artworks are approved. */
export async function loadArtworks() {
  const result = { paintings: [...BASE_PAINTINGS], sculptures: [...BASE_SCULPTURES], remote: false, uploads: 0 };
  if (!supabaseReady()) return result;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);   // never hang the page
  try {
    const cols = 'id,type,category,title,artist,year,description,image_path,model_path';
    const res = await fetch(
      `${CONFIG.supabaseUrl}/rest/v1/artworks?status=eq.approved&order=created_at.asc&select=${cols}`,
      { headers: authHeaders(), cache: 'no-store', signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();

    rows.forEach((r) => {
      const art = {
        id: r.id, type: r.type, title: r.title, artist: r.artist, year: r.year || '',
        desc: r.description || '', more: '', credit: '', source: 'upload',
        image: publicUrl(r.image_path), model: r.model_path ? publicUrl(r.model_path) : '',
      };
      if (r.type === 'sculpture') result.sculptures.push(art);
      else {
        art.category = PAINT_WALLS[r.category] ? r.category : 'painting-wall';
        result.paintings.push(art);
      }
    });
    result.remote = true;
    result.uploads = rows.length;
  } catch (err) {
    console.warn('Could not load approved uploads (showing the built-in artworks only):', err);
  } finally {
    clearTimeout(timer);
  }
  return result;
}
