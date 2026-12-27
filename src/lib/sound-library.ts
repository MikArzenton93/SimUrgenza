import crepitiiPolmonite from "@/assets/sounds/crepitii_polmonite.mp3.asset.json";
import crepitiiVelcro from "@/assets/sounds/crepitii_velcro.mp3.asset.json";
import fameAria from "@/assets/sounds/fame_aria.mp3.asset.json";
import fibrillazioneAtriale from "@/assets/sounds/fibrillazione_atriale.mp3.asset.json";
import gasping from "@/assets/sounds/gasping.mp3.asset.json";
import gorgoglio from "@/assets/sounds/gorgoglio.mp3.asset.json";
import lamenti from "@/assets/sounds/lamenti.mp3.asset.json";
import piantoAdulto from "@/assets/sounds/pianto_adulto.mp3.asset.json";
import piantoNeonato from "@/assets/sounds/pianto_neonato.mp3.asset.json";
import rantoloTerminale from "@/assets/sounds/rantolo_terminale.mp3.asset.json";
import russamento from "@/assets/sounds/russamento.mp3.asset.json";
import sibili from "@/assets/sounds/sibili.mp3.asset.json";
import soffocamento from "@/assets/sounds/soffocamento.mp3.asset.json";
import stridoreCroup from "@/assets/sounds/stridore_croup.mp3.asset.json";
import stridoreInspiratorio from "@/assets/sounds/stridore_inspiratorio.mp3.asset.json";
import toniCardiaciNormali from "@/assets/sounds/toni_cardiaci_normali.mp3.asset.json";
import tosseProduttiva from "@/assets/sounds/tosse_produttiva.mp3.asset.json";
import urlaDolore from "@/assets/sounds/urla_dolore.mp3.asset.json";
import vomito from "@/assets/sounds/vomito.mp3.asset.json";
import type { SoundItem } from "./trainee-view";

/**
 * Raccolta pronta di suoni del paziente. Ogni voce dichiara autore, licenza e pagina di origine.
 * I simulanti non leggono mai il titolo (rivelerebbe il reperto): vedono solo l'etichetta generica del gruppo.
 */

export type SoundGroup = "auscultazione" | "letto";
/** "clinica": registrazione su paziente reale dichiarata dall'autore. "effetto": suono recitato o di scena. */
export type SoundNature = "clinica" | "effetto";

export interface LibrarySound {
  id: string;
  group: SoundGroup;
  nature: SoundNature;
  title: string;
  note: string;
  url: string;
  author: string;
  licence: string;
  sourceName: string;
  sourceUrl: string;
}

export const SOUND_GROUP_LABEL: Record<SoundGroup, string> = {
  auscultazione: "Auscultazione (stetoscopio)",
  letto: "Rumori udibili accanto al paziente",
};

/** Ciò che il simulante legge mentre il suono è in riproduzione. */
export const SOUND_GROUP_TRAINEE_LABEL: Record<SoundGroup, string> = {
  auscultazione: "Auscultazione",
  letto: "Rumori del paziente",
};

export const SOUND_NATURE_LABEL: Record<SoundNature, string> = {
  clinica: "Registrazione clinica",
  effetto: "Effetto sonoro",
};

const COMMONS = "Wikimedia Commons";
const FREESOUND = "Freesound";
const BY_SA_3 = "CC BY-SA 3.0";
const CC0 = "CC0 (pubblico dominio)";

export const SOUND_LIBRARY: LibrarySound[] = [
  {
    id: "lib:crepitii-polmonite",
    group: "auscultazione",
    nature: "clinica",
    title: "Rantoli crepitanti",
    note: "Paziente con polmonite, registrato con lo stetoscopio.",
    url: crepitiiPolmonite.url,
    author: "James Heilman, MD",
    licence: BY_SA_3,
    sourceName: COMMONS,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Crackles_pneumoniaO.ogg",
  },
  {
    id: "lib:crepitii-velcro",
    group: "auscultazione",
    nature: "clinica",
    title: "Crepitii fini «a velcro»",
    note: "Paziente con fibrosi polmonare idiopatica.",
    url: crepitiiVelcro.url,
    author: "IPFeditor",
    licence: BY_SA_3,
    sourceName: COMMONS,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:IPF_Lung_Sound.ogg",
  },
  {
    id: "lib:sibili",
    group: "auscultazione",
    nature: "clinica",
    title: "Sibili espiratori",
    note: "Paziente con respiro sibilante.",
    url: sibili.url,
    author: "James Heilman, MD",
    licence: BY_SA_3,
    sourceName: COMMONS,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Wheeze2O.ogg",
  },
  {
    id: "lib:stridore-croup",
    group: "auscultazione",
    nature: "clinica",
    title: "Stridore (pediatrico)",
    note: "Stridore inspiratorio ed espiratorio in un bambino di 13 mesi con croup.",
    url: stridoreCroup.url,
    author: "James Heilman, MD",
    licence: BY_SA_3,
    sourceName: COMMONS,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Stridor_2OGG.ogg",
  },
  {
    id: "lib:stridore-inspiratorio",
    group: "auscultazione",
    nature: "effetto",
    title: "Stridore inspiratorio",
    note: "Pubblicato come «suoni per studi medici»: origine clinica non documentata.",
    url: stridoreInspiratorio.url,
    author: "tabache",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/tabache/sounds/140091/",
  },
  {
    id: "lib:toni-normali",
    group: "auscultazione",
    nature: "clinica",
    title: "Toni cardiaci normali",
    note: "Circa 70 battiti al minuto.",
    url: toniCardiaciNormali.url,
    author: "James Heilman, MD (elaborazione: Natural Philo)",
    licence: BY_SA_3,
    sourceName: COMMONS,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:HROgg_Louder.ogg",
  },
  {
    id: "lib:fibrillazione-atriale",
    group: "auscultazione",
    nature: "clinica",
    title: "Fibrillazione atriale rapida",
    note: "Toni cardiaci irregolari ad alta frequenza.",
    url: fibrillazioneAtriale.url,
    author: "James Heilman, MD",
    licence: BY_SA_3,
    sourceName: COMMONS,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:AfibO.ogg",
  },
  {
    id: "lib:gasping",
    group: "letto",
    nature: "effetto",
    title: "Gasping",
    note: "Serie di boccheggiamenti recitati.",
    url: gasping.url,
    author: "Alivvie",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/Alivvie/sounds/436781/",
  },
  {
    id: "lib:rantolo-terminale",
    group: "letto",
    nature: "effetto",
    title: "Respiro agonico / rantolo terminale",
    note: "Recitato: non è la registrazione di un paziente.",
    url: rantoloTerminale.url,
    author: "Moss___6",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/Moss___6/sounds/830016/",
  },
  {
    id: "lib:gorgoglio",
    group: "letto",
    nature: "effetto",
    title: "Gorgoglio delle vie aeree",
    note: "Suono gorgogliante e soffocato, recitato.",
    url: gorgoglio.url,
    author: "JadeW40",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/JadeW40/sounds/826999/",
  },
  {
    id: "lib:fame-aria",
    group: "letto",
    nature: "effetto",
    title: "Fame d'aria",
    note: "Uomo che fatica a respirare, recitato.",
    url: fameAria.url,
    author: "roisin.gleeson",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/roisin.gleeson/sounds/653103/",
  },
  {
    id: "lib:soffocamento",
    group: "letto",
    nature: "effetto",
    title: "Soffocamento da corpo estraneo",
    note: "Uomo che si strozza, recitato.",
    url: soffocamento.url,
    author: "pfranzen",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/pfranzen/sounds/194720/",
  },
  {
    id: "lib:russamento",
    group: "letto",
    nature: "effetto",
    title: "Respiro russante",
    note: "Russamento maschile, utile per l'ostruzione parziale delle vie aeree.",
    url: russamento.url,
    author: "mattyharm",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/mattyharm/sounds/432997/",
  },
  {
    id: "lib:tosse-produttiva",
    group: "letto",
    nature: "effetto",
    title: "Tosse produttiva",
    note: "Quattro accessi di tosse grassa, non elaborati.",
    url: tosseProduttiva.url,
    author: "unfa",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/unfa/sounds/171396/",
  },
  {
    id: "lib:vomito",
    group: "letto",
    nature: "effetto",
    title: "Vomito",
    note: "Ricostruito in studio.",
    url: vomito.url,
    author: "emilyzitek",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/emilyzitek/sounds/615890/",
  },
  {
    id: "lib:urla-dolore",
    group: "letto",
    nature: "effetto",
    title: "Urla di dolore",
    note: "Quattro urla maschili, recitate.",
    url: urlaDolore.url,
    author: "Piement_infernal",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/Piement_infernal/sounds/724173/",
  },
  {
    id: "lib:lamenti",
    group: "letto",
    nature: "effetto",
    title: "Lamenti",
    note: "Uomo che geme per il dolore, recitato.",
    url: lamenti.url,
    author: "Lord_Bennelengtone",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/Lord_Bennelengtone/sounds/867172/",
  },
  {
    id: "lib:pianto-adulto",
    group: "letto",
    nature: "effetto",
    title: "Pianto (donna)",
    note: "Donna che piange.",
    url: piantoAdulto.url,
    author: "Aurinko2222",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/Aurinko2222/sounds/99499/",
  },
  {
    id: "lib:pianto-neonato",
    group: "letto",
    nature: "effetto",
    title: "Pianto di neonato",
    note: "Neonata di tre settimane.",
    url: piantoNeonato.url,
    author: "josephvm",
    licence: CC0,
    sourceName: FREESOUND,
    sourceUrl: "https://freesound.org/people/josephvm/sounds/442655/",
  },
];

/** I suoni della raccolta nella forma usata dalla sessione: titolo generico e crediti per i simulanti. */
export const LIBRARY_SOUND_ITEMS: SoundItem[] = SOUND_LIBRARY.map((sound) => ({
  id: sound.id,
  title: sound.title,
  url: sound.url,
  traineeTitle: SOUND_GROUP_TRAINEE_LABEL[sound.group],
  credit: `${sound.author} · ${sound.sourceName} · ${sound.licence}`,
}));
