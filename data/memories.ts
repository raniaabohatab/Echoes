import type { Memory } from "@/types/memory";

/**
 * Fictional demonstration memories.
 * Every story below was written for this prototype; none belong to real people.
 * Coordinates are approximate points in public places (squares, parks, bridges,
 * viewpoints, stations) — never private residences.
 */

type Seed = Omit<Memory, "isDemo" | "isLocallyCreated" | "unlockRadiusMeters" | "location"> & {
  /** Set false for real memories shipped with the app (no "Fictional" tag). */
  isDemo?: boolean;
  place: string;
  lat: number;
  lng: number;
};

const seeds: Seed[] = [
  {
    id: "demo-last-evening",
    title: "The last evening.",
    place: "Monteliusvägen",
    lat: 59.31953,
    lng: 18.06381,
    emotion: "nostalgia",
    memoryDate: "May 2023",
    createdAt: "2026-06-02T20:14:00Z",
    isProximityLocked: false,
    teaser: "Someone stood here on their last night in the city.",
    story:
      "I spent four months wishing I could go home. On my last evening, I stood here watching the city disappear into the dark and realized that leaving was going to hurt more than arriving ever did.\n\nThe man on the next bench was eating strawberries out of a paper bag. I wanted to tell him I was leaving tomorrow, as if a stranger needed to know. I didn't. I just stayed until the lights on Riddarholmen were the only thing left.",
  },
  {
    id: "demo-small-victory",
    title: "A small victory.",
    place: "Stockholm Central Station",
    lat: 59.33028,
    lng: 18.05862,
    emotion: "hope",
    memoryDate: "October 2024",
    createdAt: "2026-05-11T08:40:00Z",
    isProximityLocked: false,
    teaser: "An email arrived on a platform, and a life quietly changed.",
    story:
      "I received the email while waiting for my train. Nobody around me knew that my entire life had just changed. I bought myself a coffee and smiled at strangers all the way home.\n\nIt was a residence permit. Two years of forms and waiting and checking my inbox at three in the morning. The coffee was terrible. I still think about how good it tasted.",
  },
  {
    id: "demo-the-orange",
    title: "The orange.",
    place: "Kungsträdgården",
    lat: 59.33128,
    lng: 18.07159,
    emotion: "joy",
    memoryDate: "Spring 2022",
    createdAt: "2026-04-21T13:02:00Z",
    isProximityLocked: false,
    teaser: "Half an orange, offered by a stranger under the cherry trees.",
    story:
      "An elderly woman sat beside me and offered me half an orange. We didn't speak the same language. We sat together for twenty minutes anyway.\n\nShe pointed at the cherry blossoms and then at her own hair, which was white, and laughed. I think she was saying they were the same colour. When she left she patted my hand twice, the way my grandmother used to.",
  },
  {
    id: "demo-before-i-knew-you",
    title: "Before I knew you.",
    place: "Skeppsholmsbron",
    lat: 59.32648,
    lng: 18.07868,
    emotion: "love",
    memoryDate: "August 2021",
    createdAt: "2026-03-30T19:30:00Z",
    isProximityLocked: false,
    teaser: "A first date, a bridge, and a lot of photographs of water.",
    story:
      "We walked across this bridge on our first date. You kept stopping to photograph the water. I kept pretending I wasn't looking at you.\n\nYou still have those pictures. Forty-one photos of the same grey water and one blurry one of my shoulder. You say that one was an accident. I've never believed you.",
  },
  {
    id: "demo-learning-to-be-alone",
    title: "Learning to be alone.",
    place: "Rosendals trädgård, Djurgården",
    lat: 59.32718,
    lng: 18.11525,
    emotion: "solitude",
    memoryDate: "September 2020",
    createdAt: "2026-02-14T11:10:00Z",
    isProximityLocked: true,
    teaser: "The first afternoon someone spent here entirely by themselves.",
    story:
      "This was the first place I went by myself after moving to Stockholm. I thought being alone meant something was missing. That afternoon, it felt like something was finally mine.\n\nI ate a cardamom bun at a long wooden table among families and couples and read the same page of my book four times. Nobody needed anything from me. I walked back along the water with my hands in my pockets and didn't call anyone.",
  },
  {
    id: "demo-first-snow",
    title: "The first snow.",
    place: "Odenplan",
    lat: 59.34297,
    lng: 18.04962,
    emotion: "wonder",
    memoryDate: "November 2019",
    createdAt: "2026-01-08T16:45:00Z",
    isProximityLocked: false,
    teaser: "Someone saw snow for the first time, right outside the station.",
    story:
      "I had never seen snow before. Everyone was rushing toward the metro while I stood outside trying to catch snowflakes in my hands. I was twenty-one years old and felt six.\n\nA man walking his dog stopped and watched me for a moment. Then he caught one on his glove and held it out so I could see the shape before it melted. He didn't say anything. He just nodded and kept walking.",
  },
  {
    id: "demo-night-we-got-lost",
    title: "The night we got lost.",
    place: "Stortorget, Gamla Stan",
    lat: 59.32502,
    lng: 18.07063,
    emotion: "nostalgia",
    memoryDate: "Midsummer 2018",
    createdAt: "2026-06-21T03:20:00Z",
    photos: [{ src: "/demo/storkyrkan-tower.jpg", w: 936, h: 1014 }],
    isProximityLocked: false,
    teaser: "A missed last train and a night that refused to end.",
    story:
      "We missed the last train and walked through the city until morning. I don't remember what we talked about, only that I didn't want the night to end.\n\nIt never really got dark. Around three the sky went pale green over the rooftops and we sat on the edge of the well here, passing a bottle of water back and forth like it was wine. Two of us live on other continents now. We still call it 'the night', as if there was only ever one.",
  },
  {
    id: "demo-saturday-mornings",
    title: "Saturday mornings.",
    place: "Medborgarplatsen",
    lat: 59.31441,
    lng: 18.07355,
    emotion: "grief",
    memoryDate: "2009–2016",
    createdAt: "2026-04-02T09:00:00Z",
    isProximityLocked: true,
    teaser: "A Saturday ritual that ended, and a square that didn't notice.",
    story:
      "My father and I met here every Saturday after he and my mother separated. He always arrived ten minutes early and pretended he hadn't. We'd get hot chocolate even in June.\n\nHe died the winter I turned twenty. I still cross this square most Saturdays. I check my watch when I get here. I am always ten minutes early now, and I don't pretend I'm not.",
  },
  {
    id: "demo-the-wrong-ferry",
    title: "The wrong ferry.",
    place: "Strandvägen",
    lat: 59.33343,
    lng: 18.08433,
    emotion: "joy",
    memoryDate: "July 2025",
    createdAt: "2026-07-03T17:55:00Z",
    isProximityLocked: false,
    teaser: "A wrong ferry, an archipelago, and no regrets.",
    story:
      "My sister and I got on the wrong boat. We meant to go to Djurgården, five minutes away, and ended up two hours out in the archipelago with one sandwich between us.\n\nWe got off at an island with a single café and a goat. We swam in our underwear. The last boat back dropped us here at eleven at night, sunburnt and starving, and we laughed so hard on the quay that a couple walking past started laughing too, without knowing why.",
  },
  {
    id: "demo-first-summer",
    title: "Everyone brought something.",
    place: "Rålambshovsparken",
    lat: 59.32842,
    lng: 18.02953,
    emotion: "joy",
    memoryDate: "June 2024",
    createdAt: "2026-06-15T15:30:00Z",
    isProximityLocked: false,
    teaser: "A picnic of people from eleven countries, and one borrowed blanket.",
    story:
      "My first summer here, a girl from my language class invited 'a few people' to a picnic. There were twenty-three of us, from eleven countries. Everyone brought something: dolma, kanelbullar, a watermelon someone carried on the bus.\n\nWe had one blanket. Most of us sat on the grass. I remember thinking, I don't have a family in this country yet, and then looking around and thinking, maybe I'm wrong.",
  },
  {
    id: "demo-under-the-linden-trees",
    title: "Under the linden trees.",
    place: "Humlegården",
    lat: 59.33935,
    lng: 18.07348,
    emotion: "wonder",
    memoryDate: "Summer 1998",
    createdAt: "2026-05-28T12:10:00Z",
    isProximityLocked: true,
    teaser: "A child, a library book, and an afternoon that seemed endless.",
    story:
      "When I was nine my mother worked late in the summers and left me here with a library book and a cheese sandwich. I thought it was the biggest park in the world.\n\nI read all of Ronja Rövardotter under one tree, lying on my stomach until the grass printed itself on my arms. I came back last year with my own daughter. The tree is still there. It is much smaller than I remember, which is how I know I grew up.",
  },
  {
    id: "demo-three-words",
    title: "Three words in Swedish.",
    place: "Slussen",
    lat: 59.31979,
    lng: 18.07238,
    emotion: "hope",
    memoryDate: "February 2017",
    createdAt: "2026-02-03T07:45:00Z",
    photos: [{ src: "/demo/towards-slussen.jpg", w: 930, h: 1004 }],
    isProximityLocked: false,
    teaser: "Three words said out loud for the first time to a stranger.",
    story:
      "I had been in Sweden for six weeks and had not said a single sentence in Swedish to anyone. An old man asked me something at the bus stop here. I understood it. I answered: 'Nej, tyvärr inte.' No, unfortunately not.\n\nHe said 'tack' and turned away, and that was all. I rode the bus with my face against the window, grinning like an idiot. Three words. I had a whole life to build out of them.",
  },
  {
    id: "demo-the-round-room",
    title: "The round room.",
    place: "Stadsbiblioteket",
    lat: 59.34331,
    lng: 18.05459,
    emotion: "solitude",
    memoryDate: "Winter 2015",
    createdAt: "2026-01-19T14:25:00Z",
    isProximityLocked: true,
    teaser: "A rotunda of books, and the comfort of being quiet together.",
    story:
      "The winter I couldn't stand my apartment, I came here every afternoon. I liked the round room because there were always other people in it, each of us alone, nobody expecting to be spoken to.\n\nThere was a woman who always sat across from me knitting something enormous and blue. We never spoke. In March she stopped coming. I hope it was because she finished it.",
  },
  {
    id: "demo-the-umbrella",
    title: "The umbrella.",
    place: "Sergels torg",
    lat: 59.33251,
    lng: 18.06446,
    emotion: "wonder",
    memoryDate: "October 2022",
    createdAt: "2026-03-10T18:05:00Z",
    isProximityLocked: false,
    teaser: "A stranger, a sudden downpour, and an umbrella that never came back.",
    story:
      "It started pouring as I came up out of the metro. A man in a long coat handed me his umbrella, said 'I'm almost home', and walked off into the rain before I could argue.\n\nIt was a very good umbrella. Black, with a wooden handle. I still have it. Every time it rains I wonder if he really was almost home, or if he just decided, that evening, to be the kind of person who gives things away.",
  },
  {
    id: "demo-the-recorder",
    title: "Every Sunday, the recorder.",
    place: "Mariatorget",
    lat: 59.31711,
    lng: 18.06343,
    emotion: "love",
    memoryDate: "2012",
    createdAt: "2026-05-05T10:30:00Z",
    isProximityLocked: true,
    teaser: "A small concert by the fountain for an audience of one.",
    story:
      "My grandfather learned the recorder at seventy-four because I was learning it at school and he said it wasn't fair that I should suffer alone. Every Sunday we sat by the fountain here and played 'Blinka lilla' very badly.\n\nPeople gave us coins once. He gave them all to me and said I was the talent. He was very clearly the talent. He played with his eyes closed.",
  },
  {
    id: "demo-the-sunset-pier",
    title: "Where we scattered nothing.",
    place: "Riddarholmen",
    lat: 59.32428,
    lng: 18.06293,
    emotion: "grief",
    memoryDate: "September 2021",
    createdAt: "2026-04-28T19:40:00Z",
    isProximityLocked: false,
    teaser: "A goodbye without a ceremony, at the edge of the water.",
    story:
      "We were supposed to scatter my best friend's ashes in the archipelago, but her family took them home to Chile, which was right. So the four of us came here instead, at sunset, with nothing to scatter.\n\nWe each threw a small stone into the water and said one thing we would never tell anyone else. Then we went and ate pizza because she would have been furious if we'd stayed sad. It was the best goodbye I could have imagined. It was not enough.",
  },
  {
    id: "demo-the-view",
    title: "The view I promised myself.",
    place: "Fjällgatan",
    lat: 59.31656,
    lng: 18.08689,
    emotion: "hope",
    memoryDate: "April 2025",
    createdAt: "2026-04-11T06:50:00Z",
    isProximityLocked: true,
    teaser: "A promise made in a hospital bed, kept at dawn.",
    story:
      "Last year, lying in a ward for three weeks, I made a list of things I'd do when I could walk properly again. Number one was to climb up here at sunrise and see the whole city.\n\nIt took me longer than it should have, stopping at every bench. The ferries were just starting. A jogger passed me and said 'heja!' without slowing down. I said it back, to her, to myself, to the whole silly beautiful city.",
  },
  {
    id: "demo-crossing-over",
    title: "We crossed it backwards.",
    place: "Djurgårdsbron",
    lat: 59.33175,
    lng: 18.09296,
    emotion: "love",
    memoryDate: "December 2016",
    createdAt: "2026-02-25T21:15:00Z",
    isProximityLocked: false,
    teaser: "Fifty years married, still crossing bridges in silly ways.",
    story:
      "My parents have been married fifty years. On their anniversary we came to walk across this bridge, where they first held hands as teenagers. My father insisted on walking it backwards, facing her, so he could 'see where they'd been'.\n\nHe walked straight into a lamp post. She laughed so hard she had to hold onto the railing. That's my parents. That's the whole marriage, really.",
  },
  {
    id: "demo-the-cliffs",
    title: "The summer of the cliffs.",
    place: "Tantolunden",
    lat: 59.31163,
    lng: 18.04953,
    emotion: "nostalgia",
    memoryDate: "Summer 2008",
    createdAt: "2026-06-30T16:20:00Z",
    isProximityLocked: true,
    teaser: "The summer before everyone left for somewhere else.",
    story:
      "The summer after school ended, five of us came here every single day. We swam off the rocks, burned sausages on a disposable grill, and made enormous plans for our lives.\n\nBy September we'd scattered to Umeå, Berlin, Lund, Sydney. We still have the group chat. It's mostly photos of children now, and someone's broken dishwasher. But once a year someone sends a picture of these rocks, and everyone replies within a minute.",
  },
  {
    id: "demo-the-kite",
    title: "The kite that wouldn't fly.",
    place: "Vasaparken",
    lat: 59.34096,
    lng: 18.04203,
    emotion: "joy",
    memoryDate: "March 2026",
    createdAt: "2026-03-22T14:00:00Z",
    isProximityLocked: false,
    teaser: "A homemade kite, a patient parent, and zero wind.",
    story:
      "My son built a kite from a bin bag and two chopsticks and was certain it would fly. There was no wind at all. We ran up and down this park for an hour, me holding it over my head, him shouting 'higher!'\n\nIt never flew. On the walk home he told everyone we passed that it had flown 'almost to the clouds'. I didn't correct him. In his version, it did.",
  },
];

seeds.push({
  id: "demo-lamps-at-three",
  title: "The lamps come on at three.",
  place: "Köpmangatan, Gamla Stan",
  lat: 59.32548,
  lng: 18.07246,
  emotion: "wonder",
  memoryDate: "December 2025",
  createdAt: "2026-12-01T15:05:00Z",
  photos: [{ src: "/demo/gamla-stan-lane.jpg", w: 928, h: 988 }],
  isProximityLocked: false,
  teaser: "A first Swedish December, and the light that arrives before the dark.",
  story:
    "Nobody warned me that in December the street lamps here come on at three in the afternoon. I walked out of a lecture into this lane and every window was already glowing, like the whole old town had decided to light candles for me.\n\nI stood by the railing with the bicycles for a long time. A man walked past with his shopping and didn't look up once. I think that's when I understood people actually live here, in a place I'd only seen on postcards.",
});

// A real memory from the person who made Echoes — not fictional.
seeds.push({
  id: "echo-last-study-session",
  title: "My last study session.",
  place: "Espresso House, near T-Centralen",
  lat: 59.33185,
  lng: 18.06105,
  emotion: "nostalgia",
  memoryDate: "December 2026",
  createdAt: "2026-12-07T19:44:00Z",
  photos: [{ src: "/demo/espresso-house.jpg", w: 900, h: 1200 }],
  isProximityLocked: false,
  isDemo: false,
  teaser: "One last afternoon of studying before leaving Stockholm.",
  story:
    "My last study session in Stockholm. I came here with my laptop and a long list of things to finish before I leave, and mostly I just sat and looked around: the coffee tree in the middle of the room, the big clock on the wall, everyone bent over their screens the same way I was.\n\nI had a blast studying abroad here. I arrived in August not knowing anyone, not knowing which side of the escalator to stand on, and somehow this city became mine. The dark afternoons, the fika breaks, the walks home over the water. I'm going to miss Stockholm more than I know how to say.\n\nWhen I finally packed up, I almost left my keys on the table. Maybe part of me was looking for a reason to come back.",
});

const DEMO_RADIUS = 100;

export const DEMO_MEMORIES: Memory[] = seeds.map(({ place, lat, lng, isDemo, ...rest }) => ({
  ...rest,
  location: { name: place, city: "Stockholm", latitude: lat, longitude: lng },
  unlockRadiusMeters: DEMO_RADIUS,
  isDemo: isDemo ?? true,
  isLocallyCreated: false,
}));
