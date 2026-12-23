import type { FluchId } from '../core/typen.ts';

/** art: Bauplan der Pixelpuppe, ton: Farbdrehung in Grad, hell: Helligkeit */
export interface Figur { name: string; art: 'kraehe' | 'wachs' | 'brunnen' | 'porzellan' | 'uhr' | 'spinne' | 'haendler'; ton?: number; hell?: number; fluch?: FluchId; start: string; schwach: string; treffer: string; sieg: string; tod: string }

const s = (start: string, schwach: string, treffer: string, sieg: string, tod: string) => ({ start, schwach, treffer, sieg, tod });
export const FIGUREN: Record<string, Figur> = {
  // Hausgeister ohne Fluch
  federmagd: { name: 'Die Federmagd', art: 'kraehe', ton: 150, ...s('Die Herrschaft empfängt noch nicht.', 'Staub wische ich fester.', 'Mein Kragen!', 'Ich fege dich auf.', 'Ich … kündige …') },
  talgjunge: { name: 'Der Talgjunge', art: 'wachs', ton: 300, ...s('Darf ich mitspielen? Nur kurz?', 'Kitzelt.', 'Au! Das tropft!', 'Noch eine Runde!', 'Schon … aus …') },
  zisternenwirt: { name: 'Der Zisternenwirt', art: 'brunnen', ton: 60, ...s('Trink erst einen Schluck.', 'Verdünnt.', 'Mein Fass!', 'Zahlen, bitte.', 'Leer …') },
  flickenliese: { name: 'Die Flickenliese', art: 'porzellan', ton: 90, ...s('Du hast da eine lose Naht.', 'Ein Kratzer.', 'Das klebt niemand mehr!', 'Ich nähe dich zu.', 'Scherben … bringen …') },
  tuermer: { name: 'Der Türmer', art: 'uhr', ton: 200, ...s('Du kommst zu spät.', 'Tick.', 'Meine Feder springt!', 'Deine Zeit ist um.', 'Stehen … geblieben …') },
  kammerweberin: { name: 'Die Kammerweberin', art: 'spinne', ton: 70, ...s('Bleib ruhig sitzen. Ganz ruhig.', 'Kaum ein Zittern im Netz.', 'Meine Fäden!', 'Eingewickelt.', 'Der Faden … reißt …') },
  // Hausherren mit Fluch
  kraehenwitwe: { name: 'Die Krähenwitwe', art: 'kraehe', fluch: 'verdeckt', ...s('Setz dich, Täubchen. Der Stuhl ist noch warm.', 'War das ein Flügelschlag?', 'Meine Federn! Das zahlst du mir.', 'Deine Augen nehme ich zuerst.', 'Wir … fliegen … weiter …') },
  wachsmann: { name: 'Der Wachsmann', art: 'wachs', fluch: 'schmelze', ...s('Spiel schnell. Ich tropfe.', 'Nicht einmal lauwarm.', 'Heiß! Viel zu heiß!', 'Du brennst kürzer als ich.', 'Löscht … das … Licht …') },
  brunnenkoenig: { name: 'Der Brunnenkönig', art: 'brunnen', fluch: 'ertraenkt', ...s('Hundert Jahre unten. Endlich Besuch.', 'Ein Tropfen. Mehr nicht.', 'Das Wasser steigt!', 'Komm mit hinunter.', 'So … tief …') },
  porzellanmutter: { name: 'Die Porzellanmutter', art: 'porzellan', fluch: 'zwillinge', ...s('Zwillinge dulde ich nicht.', 'Benimm dich.', 'Ein Sprung! In meinem Gesicht!', 'Ab ins Regal mit dir.', 'Vorsicht … zerbrechlich …') },
  stundenzaehler: { name: 'Der Stundenzähler', art: 'uhr', fluch: 'heilung', ...s('Ich habe alle Zeit. Du nicht.', 'Eine verlorene Sekunde.', 'Die Zeiger! Wer dreht da?', 'Dreizehn Uhr.', 'Letzter … Schlag …') },
  achtaeugige: { name: 'Die Achtäugige', art: 'spinne', fluch: 'netz', ...s('Ich sehe dein Blatt. Achtfach.', 'Ich blinzle nicht einmal.', 'Mein schönstes Auge!', 'Komm näher. Noch näher.', 'Dunkel … überall …') },
  russvater: { name: 'Der Rußvater', art: 'wachs', ton: 180, hell: 0.5, fluch: 'farbe', ...s('Eine deiner Farben gehört mir.', 'Asche auf Asche.', 'Es glimmt wieder!', 'Schwarz steht dir.', 'Verraucht …') },
  aschenbraut: { name: 'Die Aschenbraut', art: 'kraehe', ton: 280, hell: 1.35, fluch: 'schlaf', ...s('Deine Gäste wirken müde.', 'Pst. Sie schlafen.', 'Mein Schleier!', 'Gute Nacht.', 'Endlich … Ruhe …') },
  salzkoenig: { name: 'Der Salzkönig', art: 'brunnen', ton: 150, hell: 1.25, fluch: 'zoll', ...s('Bei mir kostet alles.', 'Kleingeld.', 'Meine Schatzkammer!', 'Die Rechnung, bitte.', 'Bankrott …') },
  nachtkind: { name: 'Das Nachtkind', art: 'porzellan', ton: 230, hell: 0.7, fluch: 'echo', ...s('Zeig mir etwas Neues.', 'Langweilig!', 'Das kannte ich noch nicht!', 'Nochmal! Nochmal!', 'Ich will … nicht … schlafen …') },
  hausherr: { name: 'Der Hausherr', art: 'uhr', ton: 330, hell: 0.85, fluch: 'doppel', ...s('Alles hier gehört mir. Du auch.', 'Mein Haus lacht über dich.', 'Die Mauern! Spürst du das?', 'Willkommen in der Familie.', 'Das Haus … fällt …') },
};
export const GEISTER = Object.keys(FIGUREN).filter((k) => !FIGUREN[k].fluch);
export const HERREN = Object.keys(FIGUREN).filter((k) => FIGUREN[k].fluch && k !== 'hausherr');

/** {x} wird durch das konkrete Ziel ersetzt (Farbe oder Pokerhand). */
export const FLUECHE: Record<FluchId, { name: string; text: string }> = {
  verdeckt: { name: 'Gestohlene Blicke', text: 'Jede dritte gezogene Karte liegt verdeckt.' },
  schmelze: { name: 'Schmelze', text: 'Nach jeder Hand schmilzt deine höchste verbliebene Handkarte für diesen Kampf.' },
  ertraenkt: { name: 'Ertränkt', text: 'Deine meistgespielte Hand richtet keinen Schaden an: {x}.' },
  zwillinge: { name: 'Keine Zwillinge', text: 'Paar und Zwei Paare richten keinen Schaden an.' },
  heilung: { name: 'Zurückgedreht', text: 'Nach jeder Hand heilt er 8 % seiner Lebenskraft.' },
  netz: { name: 'Eingesponnen', text: 'Zwei deiner Handkarten kleben im Netz und sind nicht spielbar. Nach jeder Hand trifft es andere.' },
  farbe: { name: 'Verrußt', text: 'Karten dieser Farbe geben nichts und lösen keine Gäste aus: {x}.' },
  schlaf: { name: 'Schlummer', text: 'Ein Gast schläft. Nach jeder Hand schläft der nächste.' },
  zoll: { name: 'Salzzoll', text: 'Jeder Abwurf kostet 3 Münzen.' },
  echo: { name: 'Kenn ich schon', text: 'Eine Pokerhand, die du in diesem Kampf schon gespielt hast, heilt es, statt zu schaden.' },
  doppel: { name: 'Zwei Gesichter', text: 'Ab halber Lebenskraft legt er einen zweiten Fluch auf dich.' },
};
