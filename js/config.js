// Joululahja 2026: all texts, clips and dates live here.
// Change anything in this file, push to GitHub, and the page updates in about a minute.
window.JOULU = {
  // Envelope text on the first screen
  recipient: 'Valtterille',

  // Doors screen: the big heading at the top, and the line under the music video
  heading: 'Iloista Joulua!',
  greeting: 'Mukavaa vaihto-oppilaskevättä Hong Kongissa!',

  // Doors open from this moment (Finnish time). Before it, the envelope shows a countdown.
  unlockAt: '2026-12-24T12:10:00+02:00',

  // Front-page song (YouTube video id). Starts at `start` seconds and loops back there at `end`
  // seconds (or `cutEnd` seconds before the end of the video). cover: true = the video is just a still album
  // cover (a "Topic" channel track): show the whole cover in the middle instead of the video.
  // volume: 0–100 (100 = YouTube's full volume).
  song: { id: 'pP5YoDcYHb4', start: 0, end: 163, volume: 50 },   // end 163 s = 2:43

  // Envelope-screen sound (YouTube video id), looped from `start` to `end` seconds.
  envelopeSound: { id: 'vOm8m1aue2Y', start: 30, end: 40 },

  // Optional real door-creak recording, e.g. 'assets/creak.m4a'. null = built-in sound.
  creakFile: null,

  // The doors, in opening order.
  //   number      the number painted on the door (default: its place in the list)
  //   clip.id     YouTube video id; clip.start / clip.end in seconds (end is optional)
  //   ticketAfter seconds until the ticket slides up even if the clip is still playing
  //   fx          animation under the icon: 'pop' | 'steam' | 'waves' | 'money'
  //               ('money': a big 100 € note as the icon, and notes fluttering down the screen)
  //   line2 / tip optional second line, and the note shown when it is tapped
  doors: [
    {
      number: 24,
      // TODO: stand-in texts, to be replaced with your own
      title: 'Sata euroa',
      clip: { id: '-0kcet4aPpQ', start: 0 },
      ticketAfter: 60,
      fx: 'money',
      line: 'Joulupukki kävi pankissa.',
      ticket: { text: '100 € – käytä mihin haluat.', stub: 'Joulu 2026' }
    }
  ]
};
