import type { Post } from "./blog";

/**
 * Guides added in December 2026 (appended to POSTS in lib/blog.ts): the
 * occasions that have design pages but no guide yet — birthdays, the 60th
 * (shashtiabdapoorthi / மணிவிழா), wedding anniversaries, the Sikh Anand
 * Karaj — and beach weddings, for the Beach Mandap 3D design.
 */
export const DEC_POSTS: Post[] = [
  {
    slug: "birthday-invitation-message",
    metaTitle: "Birthday Invitation Message for WhatsApp (Tamil & English)",
    description:
      "Birthday invitation messages to copy for WhatsApp — first birthday, kids' parties, 50th and 60th, in Tamil and English — and what to include.",
    ogTitle: "Birthday Invitation Messages You Can Copy",
    title: "Birthday Invitation Messages for WhatsApp, in Tamil & English",
    excerpt:
      "Copy-ready birthday invitation messages — a baby's first birthday, kids' parties, milestone birthdays for parents — plus what every invite should say.",
    keywords: [
      "birthday invitation message",
      "first birthday invitation message",
      "birthday invitation message for WhatsApp",
      "பிறந்தநாள் அழைப்பிதழ்",
      "birthday invitation in Tamil",
    ],
    published: "2026-12-07",
    updated: "2026-12-07",
    readMinutes: 6,
    related: ["whatsapp-wedding-invitation-message", "naming-ceremony-invitation-wording", "shashtiabdapoorthi-invitation-wording"],
    body: [
      {
        t: "p",
        text: "A birthday invitation can be one line on WhatsApp or a full card with a countdown and directions. Either way, guests need the same few things: whose birthday, when, where, and whether to reply. Below are messages you can copy for a baby's first birthday, a kids' party and a parent's milestone birthday, in English and Tamil.",
      },
      { t: "h2", text: "What to include", id: "include" },
      {
        t: "ol",
        items: [
          "Whose birthday it is — and which one, if it is a milestone (1st, 18th, 50th, 60th).",
          "The date, the day of the week and the time. For a party with a cake-cutting, give that time too.",
          "The venue with its address and a map link — especially for a hall or a restaurant guests have not been to.",
          "Who is inviting: the parents for a child's birthday, the children for a parent's.",
          "Anything guests should know: a theme or dress colour, lunch or dinner, parking, \"no gifts please\".",
          "How to reply, so you can count heads for the food and return gifts.",
        ],
      },
      { t: "h2", text: "First birthday invitation messages", id: "first" },
      {
        t: "sample",
        lang: "en",
        title: "First birthday — English",
        lines: [
          "Our little star is turning ONE! ⭐",
          "Join us for Aadhya's first birthday",
          "on Sunday, 17 January 2027, at 6:30 PM",
          "at Green Park Hall, Anna Nagar, Chennai.",
          "Cake-cutting at 7 PM, followed by dinner.",
          "Your blessings are the best gift — with love, Karthik & Divya",
        ],
      },
      {
        t: "sample",
        lang: "ta",
        title: "முதல் பிறந்தநாள் — தமிழ்",
        lines: [
          "அன்புடையீர்,",
          "எங்கள் அன்புச் செல்வி ஆத்யாவின் முதல் பிறந்தநாள் விழா",
          "17 ஜனவரி 2027 ஞாயிற்றுக்கிழமை மாலை 6.30 மணிக்கு",
          "சென்னை அண்ணா நகர், கிரீன் பார்க் அரங்கில் நடைபெற உள்ளது.",
          "தாங்கள் குடும்பத்துடன் வருகை தந்து குழந்தையை வாழ்த்துமாறு அன்புடன் அழைக்கிறோம்.",
          "அன்புடன், கார்த்திக் – திவ்யா",
        ],
      },
      { t: "h2", text: "Kids' birthday party messages", id: "kids" },
      {
        t: "ul",
        items: [
          "Arjun is turning 6! 🎈 Come for games, cake and a magic show on Saturday, 23 January, 4–7 PM, at our home. Directions and RSVP: [link]",
          "It's a superhero party! 🦸 Dress as your favourite hero and join Meera's 8th birthday — Sunday, 31 January, 5 PM, at FunZone, Velachery. Please reply by 25 January: [link]",
          "Pizza, balloons and a bouncy castle — Rohan turns 5 on 7 February! 4:30 PM at Lakeview Clubhouse. Let us know if your little one can come: [link]",
        ],
      },
      {
        t: "tip",
        text: "For a kids' party, put an end time in the message. Parents plan their pick-up around it, and you won't have a hall full of children at 9 PM.",
      },
      { t: "h2", text: "Milestone birthdays for parents", id: "milestone" },
      {
        t: "p",
        text: "A 50th, 60th or 75th birthday is usually hosted by the children, and the tone is warmer and more formal — often with a pooja in the morning and a family lunch.",
      },
      {
        t: "ul",
        items: [
          "Our Appa turns 60! Please join us for his birthday celebration on Sunday, 14 February, with a pooja at 9 AM and lunch at 12:30 PM, at Sri Krishna Mahal, Coimbatore. With love, Ramesh & Priya.",
          "Fifty years of laughter, wisdom and love — help us celebrate Amma's 50th birthday on Saturday, 6 March, 7 PM, at Meenakshi Hall, Madurai. Invitation and directions: [link]",
          "எங்கள் அப்பாவின் 75வது பிறந்தநாள் விழாவுக்கு உங்களை அன்புடன் அழைக்கிறோம் — 21 மார்ச், ஞாயிறு காலை 10 மணி. அழைப்பிதழ், வழி: [link]",
        ],
      },
      {
        t: "p",
        text: "For a 60th that is celebrated as a re-wedding (shashtiabdapoorthi or மணிவிழா), see our separate guide to 60th birthday invitation wording — the card follows wedding customs.",
      },
      { t: "h2", text: "Short messages to forward", id: "short" },
      {
        t: "ul",
        items: [
          "You're invited! 🎂 [Name]'s birthday, [date], [time], [place]. Hope to see you there: [link]",
          "Save the date — [Name] turns [age] on [date]! Details and RSVP: [link]",
          "பிறந்தநாள் அழைப்பு 🎂 [பெயர்] — [தேதி], [நேரம்], [இடம்]. அவசியம் வாருங்கள்! [link]",
        ],
      },
      { t: "h2", text: "Sending it on WhatsApp", id: "whatsapp" },
      {
        t: "p",
        text: "Send the message with one link rather than a long text and a separate location pin. A live invitation link carries the time, the map, an add-to-calendar button and an RSVP, so you can see who is coming without chasing replies. For elders, a short phone call before the message still means a lot.",
      },
      {
        t: "cta",
        title: "Make a birthday invitation",
        text: "Animated birthday designs with balloons, cake-cutting and confetti — first birthdays, kids' parties and milestone birthdays, in Tamil or English. Try any design free.",
        href: "/invitations/birthday",
        button: "See birthday designs",
      },
    ],
    faq: [
      {
        q: "How early should I send a birthday invitation?",
        a: "About two weeks ahead for a party at a hall or restaurant, and a week ahead for a small party at home. Send a short reminder the day before.",
      },
      {
        q: "How do I say \"no gifts\" politely?",
        a: "Try \"Your blessings and presence are the only gifts we wish for\" or \"No gifts please — just come and celebrate with us.\"",
      },
      {
        q: "Who should send a child's birthday invitation?",
        a: "The parents, in their names. For a first birthday, many families add the grandparents' names as well.",
      },
    ],
  },
  {
    slug: "shashtiabdapoorthi-invitation-wording",
    metaTitle: "60th Birthday & Shashtiabdapoorthi Invitation Wording",
    description:
      "Shashtiabdapoorthi (மணிவிழா) invitation wording in Tamil and English — what to include, sample cards and WhatsApp messages for a 60th, 70th or 80th.",
    ogTitle: "Shashtiabdapoorthi (மணிவிழா) Invitation Wording",
    title: "60th Birthday & Shashtiabdapoorthi Invitation Wording (மணிவிழா அழைப்பிதழ்)",
    excerpt:
      "Copy-ready wording for a 60th birthday celebrated as shashtiabdapoorthi or மணிவிழா — a traditional Tamil card, an English version and WhatsApp messages.",
    keywords: [
      "shashtiabdapoorthi invitation",
      "60th birthday invitation wording",
      "மணிவிழா அழைப்பிதழ்",
      "sashtiapthapoorthi invitation in Tamil",
      "sathabhishekam invitation",
    ],
    published: "2026-12-07",
    updated: "2026-12-07",
    readMinutes: 6,
    related: ["tamil-wedding-invitation-wording", "wedding-anniversary-invitation-wording", "birthday-invitation-message"],
    body: [
      {
        t: "p",
        text: "When a man completes sixty years, the sixty-year cycle of the Tamil calendar comes full circle, and many families celebrate it as a second wedding: shashtiabdapoorthi (சஷ்டியப்த பூர்த்தி), also called மணிவிழா or the 60th kalyanam. The couple sit for homams, the thirumangalyam is tied again, and children and grandchildren seek their blessings. The invitation is sent by the children and follows the style of a wedding card.",
      },
      { t: "h2", text: "What to include", id: "include" },
      {
        t: "ol",
        items: [
          "Invocation — உ, ஸ்ரீ விநாயகர் துணை, or your family deity.",
          "The title — சஷ்டியப்த பூர்த்தி / மணிவிழா அழைப்பிதழ்.",
          "The couple's names, with the husband's age (\"completing 60 years\").",
          "The date, the day and the muhurtham time; the homams if they start earlier.",
          "The venue — a hall, the family temple, or home — with address and map link.",
          "Lunch timing.",
          "The names of the children and grandchildren who are inviting.",
        ],
      },
      { t: "h2", text: "Traditional Tamil wording", id: "tamil" },
      {
        t: "sample",
        lang: "ta",
        title: "சஷ்டியப்த பூர்த்தி அழைப்பிதழ்",
        lines: [
          "உ",
          "ஸ்ரீ விநாயகர் துணை",
          "சஷ்டியப்த பூர்த்தி (மணிவிழா) அழைப்பிதழ்",
          "நிகழும் மங்களகரமான நன்னாளில், இறையருளாலும் பெரியோர்களின் ஆசியாலும்",
          "எங்கள் அன்புத் தந்தை திரு. எஸ். ராமநாதன் அவர்களுக்கும்",
          "அன்புத் தாயார் திருமதி. ஆர். கமலா அவர்களுக்கும்",
          "24 ஜனவரி 2027 ஞாயிற்றுக்கிழமை காலை 9.00 – 10.30 மணிக்குள்",
          "சஷ்டியப்த பூர்த்தி விழா நடைபெற உள்ளது.",
          "அதுசமயம் தாங்கள் தங்கள் குடும்பத்துடன் வருகை தந்து ஆசி பெறுமாறு அன்புடன் அழைக்கிறோம்.",
          "இடம்: ஸ்ரீ லக்ஷ்மி மஹால், தஞ்சாவூர்",
          "தங்கள் நல்வரவை எதிர்நோக்கும், மகன்கள், மகள்கள், பேரக்குழந்தைகள்",
        ],
      },
      { t: "h2", text: "English wording", id: "english" },
      {
        t: "sample",
        lang: "en",
        title: "Shashtiabdapoorthi invitation",
        lines: [
          "With the blessings of Lord Ganesha",
          "We joyfully invite you to the Shashtiabdapoorthi of our beloved parents",
          "Mr. S. Ramanathan & Mrs. R. Kamala",
          "as Appa completes sixty years",
          "on Sunday, 24 January 2027, muhurtham 9:00 – 10:30 AM",
          "at Sri Lakshmi Mahal, Thanjavur. Lunch follows.",
          "Your presence and blessings will make the day complete.",
          "With love, their children and grandchildren",
        ],
      },
      { t: "h2", text: "70th and 80th: Bhimaratha Shanti and Sathabhishekam", id: "later" },
      {
        t: "p",
        text: "The same card works for the later milestones — change the title and the age. At seventy (or seventy-seven in some families) it is Bhimaratha Shanti (பீமரத சாந்தி). At eighty, after the man has seen a thousand full moons, it is Sathabhishekam (சதாபிஷேகம்), and it is celebrated with the same reverence as a wedding.",
      },
      {
        t: "tip",
        text: "Ask your priest or family elders to fix the date — it usually follows the husband's birth star (நட்சத்திரம்) in his sixty-first year, not his calendar birthday.",
      },
      { t: "h2", text: "WhatsApp messages", id: "whatsapp" },
      {
        t: "ul",
        items: [
          "வணக்கம்! எங்கள் அப்பா – அம்மாவின் மணிவிழா 24 ஜனவரி, ஞாயிறு காலை 9 மணிக்கு, தஞ்சாவூர் ஸ்ரீ லக்ஷ்மி மஹாலில். குடும்பத்துடன் வந்து ஆசி வழங்குங்கள் 🙏 அழைப்பிதழ்: [link]",
          "Appa completes sixty! We are celebrating his Shashtiabdapoorthi with Amma on Sunday, 24 January, 9 AM, at Sri Lakshmi Mahal, Thanjavur. Please come and bless them — invitation and directions: [link]",
        ],
      },
      {
        t: "cta",
        title: "Make a shashtiabdapoorthi invitation",
        text: "Temple-style designs with gold kolam, mangalam and nadaswaram — in Tamil or English, with the muhurtham, map and RSVP. Try any design free.",
        href: "/invitations/shashtiabdapoorthi-invitation",
        button: "See designs",
      },
    ],
    faq: [
      {
        q: "Who sends the shashtiabdapoorthi invitation?",
        a: "The couple's children, in their names; many families add the grandchildren too. The couple themselves do not usually invite.",
      },
      {
        q: "Is shashtiabdapoorthi the same as a 60th birthday?",
        a: "It marks the husband's sixtieth year, but it is celebrated as a renewal of the couple's marriage, with homams and the thirumangalyam tied again — closer to a wedding than a birthday party.",
      },
      {
        q: "What gift do guests give at a மணிவிழா?",
        a: "Guests usually seek the couple's blessings and give a shawl, a fruit basket or a cash gift in a cover. Many invitations now say \"your blessings are the only gift we seek\".",
      },
    ],
  },
  {
    slug: "wedding-anniversary-invitation-wording",
    metaTitle: "Wedding Anniversary Invitation Wording (25th, 50th & More)",
    description:
      "Wedding anniversary invitation wording to copy — silver (25th), ruby (40th) and golden (50th) — hosted by the couple or their children, plus WhatsApp messages.",
    title: "Wedding Anniversary Invitation Wording: 25th, 40th, 50th and More",
    excerpt:
      "Anniversary invitation wording for every milestone — from a 10th dinner with friends to a golden jubilee hosted by the children — in English and Tamil.",
    keywords: [
      "wedding anniversary invitation wording",
      "25th anniversary invitation",
      "50th anniversary invitation message",
      "silver jubilee invitation",
      "திருமண நாள் அழைப்பிதழ்",
    ],
    published: "2026-12-07",
    updated: "2026-12-07",
    readMinutes: 5,
    related: ["shashtiabdapoorthi-invitation-wording", "wedding-reception-invitation-message", "whatsapp-wedding-invitation-message"],
    body: [
      {
        t: "p",
        text: "An anniversary invitation depends on who is hosting. When the couple invite, it reads like a party invitation. When the children host a 25th or 50th as a surprise or a family function, it reads more like a tribute. Here is wording for both, by milestone.",
      },
      { t: "h2", text: "Milestone names", id: "names" },
      {
        t: "ul",
        items: [
          "10th — tin (or aluminium)",
          "25th — silver jubilee",
          "40th — ruby",
          "50th — golden jubilee",
          "60th — diamond jubilee",
        ],
      },
      { t: "h2", text: "When the couple invite", id: "couple" },
      {
        t: "sample",
        lang: "en",
        title: "10th anniversary — dinner",
        lines: [
          "Ten years, two kids and one very patient dog later —",
          "Vikram & Ananya invite you to celebrate their 10th wedding anniversary",
          "on Saturday, 13 February 2027, at 7:30 PM",
          "at The Terrace, Indiranagar, Bengaluru.",
          "Dinner, music and old wedding photos guaranteed.",
        ],
      },
      { t: "h2", text: "When the children host", id: "children" },
      {
        t: "sample",
        lang: "en",
        title: "25th anniversary — silver jubilee",
        lines: [
          "Twenty-five years of love, laughter and togetherness",
          "Please join us in celebrating the Silver Jubilee of our parents",
          "Mr. Senthil Kumar & Mrs. Revathi",
          "on Sunday, 7 March 2027, at 7 PM",
          "at Hotel Annapoorna Grand, Coimbatore. Dinner follows.",
          "With love, Nithin & Keerthana",
        ],
      },
      {
        t: "sample",
        lang: "en",
        title: "50th anniversary — golden jubilee",
        lines: [
          "Fifty golden years",
          "Our parents, Mr. Natarajan & Mrs. Saraswathi,",
          "were married on 2 April 1977.",
          "Their children and grandchildren invite you to celebrate",
          "their Golden Jubilee on Friday, 2 April 2027, at 11 AM,",
          "at Kalyana Mandapam, Mylapore, Chennai. Lunch follows.",
          "Your blessings are the only gift they wish for.",
        ],
      },
      {
        t: "sample",
        lang: "ta",
        title: "திருமண நாள் விழா — தமிழ்",
        lines: [
          "அன்புடையீர்,",
          "எங்கள் அன்புப் பெற்றோர் திரு. நடராஜன் – திருமதி. சரஸ்வதி அவர்களின்",
          "50வது திருமண நாள் (பொன்விழா) கொண்டாட்டம்",
          "2 ஏப்ரல் 2027 வெள்ளிக்கிழமை காலை 11 மணிக்கு",
          "சென்னை மயிலாப்பூர் கல்யாண மண்டபத்தில் நடைபெற உள்ளது.",
          "தாங்கள் குடும்பத்துடன் வருகை தந்து வாழ்த்துமாறு அன்புடன் அழைக்கிறோம்.",
          "அன்புடன், மகன்கள், மகள்கள், பேரக்குழந்தைகள்",
        ],
      },
      {
        t: "tip",
        text: "Planning a surprise? Put \"It's a surprise — please don't tell them!\" in bold at the top of the message, and send the invitation from a sibling's phone, not the family group.",
      },
      { t: "h2", text: "WhatsApp messages", id: "whatsapp" },
      {
        t: "ul",
        items: [
          "Amma & Appa complete 25 years together! 💍 Join us for their silver jubilee dinner on Sunday, 7 March, 7 PM, at Hotel Annapoorna Grand, Coimbatore. Invitation & directions: [link]",
          "We're celebrating 10 years! 🥂 Dinner at The Terrace, Saturday 13 Feb, 7:30 PM — say you'll come: [link]",
          "அப்பா – அம்மாவின் 50வது திருமண நாள் விழாவுக்கு அன்புடன் அழைக்கிறோம் — 2 ஏப்ரல், காலை 11 மணி. அழைப்பிதழ்: [link]",
        ],
      },
      {
        t: "cta",
        title: "Make an anniversary invitation",
        text: "Anniversary designs with the couple's photos, a then-and-now story and a countdown — for a dinner with friends or a golden jubilee with the whole family. Try any design free.",
        href: "/invitations/anniversary",
        button: "See anniversary designs",
      },
    ],
    faq: [
      {
        q: "Who should host a 25th or 50th anniversary?",
        a: "Traditionally the children host the big milestones, and the invitation goes out in their names. For other years, the couple usually invite their friends themselves.",
      },
      {
        q: "Should I mention the wedding year on the card?",
        a: "For a golden or silver jubilee, yes — \"married on 2 April 1977\" is a lovely detail, and guests enjoy seeing the original wedding photo next to a recent one.",
      },
      {
        q: "Is it fine to send an anniversary invitation on WhatsApp?",
        a: "Yes. Call the elders first, then share one link with the time, the venue and directions.",
      },
    ],
  },
  {
    slug: "anand-karaj-invitation-wording",
    metaTitle: "Anand Karaj Invitation Wording for a Sikh Wedding",
    description:
      "Sikh wedding (Anand Karaj) invitation wording in English with Gurmukhi blessings — the Gurdwara ceremony, Milni, Langar and reception, plus WhatsApp messages.",
    title: "Anand Karaj Invitation Wording for a Sikh Wedding",
    excerpt:
      "How to word an Anand Karaj invitation — the Ik Onkar blessing, the Milni, the ceremony at the Gurdwara, Langar and the reception — with samples to copy.",
    keywords: [
      "Anand Karaj invitation wording",
      "Sikh wedding invitation",
      "Punjabi wedding invitation wording",
      "Sikh wedding card",
      "Gurdwara wedding invitation",
    ],
    published: "2026-12-07",
    updated: "2026-12-07",
    readMinutes: 5,
    related: ["wedding-invitation-wording-all-religions", "wedding-reception-invitation-message", "whatsapp-wedding-invitation-message"],
    body: [
      {
        t: "p",
        text: "In a Sikh wedding the couple are married in the Anand Karaj — \"blissful union\" — before the Guru Granth Sahib, walking around it four times as the Laavan are sung. Most invitations open with a blessing from the Guru and list the day's events in order: the Milni when the families meet, the Anand Karaj, Langar, and often a reception in the evening.",
      },
      { t: "h2", text: "What to include", id: "include" },
      {
        t: "ol",
        items: [
          "The blessing at the top — ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ (Ik Onkar Satgur Prasad), often with the Khanda.",
          "The hosts — usually the bride's or groom's parents — and both families.",
          "The couple's names, with Kaur and Singh.",
          "The date, and the timings for the Milni, the Anand Karaj and Langar.",
          "The Gurdwara's name and address, with a map link.",
          "The reception, if there is one, with its own time and venue.",
          "A gentle note for guests: heads covered in the Gurdwara, shoes off at the entrance.",
        ],
      },
      { t: "h2", text: "Formal wording", id: "formal" },
      {
        t: "sample",
        lang: "en",
        title: "Anand Karaj invitation",
        lines: [
          "ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ",
          "With the blessings of Waheguru",
          "Sardar Gurpreet Singh & Sardarni Harjeet Kaur",
          "request the honour of your presence at the Anand Karaj of their daughter",
          "Simran Kaur",
          "with Arjun Singh, son of S. Manjit Singh & Smt. Balwinder Kaur",
          "on Sunday, 14 February 2027",
          "Milni 9:00 AM · Anand Karaj 10:30 AM · Langar 12:30 PM",
          "at Gurdwara Singh Sabha, Model Town, Ludhiana.",
          "With best compliments from family and friends",
        ],
      },
      { t: "h2", text: "Modern wording", id: "modern" },
      {
        t: "sample",
        lang: "en",
        title: "Anand Karaj — modern",
        lines: [
          "With the Guru's blessings, and with our families by our side,",
          "Simran & Arjun",
          "are getting married!",
          "Anand Karaj on Sunday, 14 February 2027, 10:30 AM",
          "Gurdwara Singh Sabha, Model Town, Ludhiana",
          "Followed by Langar, and a reception at 7 PM at Royal Banquets.",
          "Come celebrate with us!",
        ],
      },
      {
        t: "tip",
        text: "Many guests attending their first Anand Karaj don't know to bring a head covering. A line such as \"Heads covered in the Gurdwara — scarves will be available\" saves everyone a moment's worry.",
      },
      { t: "h2", text: "Wedding functions to list", id: "functions" },
      {
        t: "ul",
        items: [
          "Roka or Kurmai (engagement)",
          "Akhand Path or Sehaj Path at home",
          "Mehndi and Sangeet",
          "Chooda (the bride's bangle ceremony) and Vatna (haldi)",
          "Milni, Anand Karaj and Langar",
          "Doli and the reception",
        ],
      },
      { t: "h2", text: "WhatsApp messages", id: "whatsapp" },
      {
        t: "ul",
        items: [
          "Sat Sri Akal ji! 🙏 With Waheguru's blessings, Simran & Arjun's Anand Karaj is on Sunday, 14 February, 10:30 AM, at Gurdwara Singh Sabha, Model Town. Please join us — invitation, timings and directions: [link]",
          "Simran & Arjun are getting married! Anand Karaj at 10:30 AM, Langar after, reception at 7 PM. Every detail in one place: [link]",
        ],
      },
      {
        t: "cta",
        title: "Make an Anand Karaj invitation",
        text: "Sikh wedding designs with the Khanda, phulkari and Gurdwara gold — the Milni, Anand Karaj, Langar and reception, each with a map. Try any design free.",
        href: "/invitations/anand-karaj-invitation",
        button: "See Anand Karaj designs",
      },
    ],
    faq: [
      {
        q: "Who sends a Sikh wedding invitation?",
        a: "Usually the bride's or groom's parents, in their names. Couples planning their own wedding often invite in their own names, with \"together with our families\".",
      },
      {
        q: "What time is the Anand Karaj?",
        a: "In the morning — the ceremony is traditionally completed before noon, with Langar after it. The reception, if any, is in the evening.",
      },
      {
        q: "Should the invitation include Gurmukhi?",
        a: "Most families open with ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ or another line from Gurbani, and write the rest in English or Punjabi so every guest can read it.",
      },
    ],
  },
  {
    slug: "beach-wedding-india",
    metaTitle: "Beach Wedding in India: Ideas, Planning & Invitation Wording",
    description:
      "Planning a beach wedding in India — choosing the coast and season, sunset timing, the mandap on the sand, guest tips — and invitation wording to copy.",
    ogTitle: "Beach Wedding in India: A Complete Guide",
    title: "Beach Wedding in India: Ideas, Planning and Invitation Wording",
    excerpt:
      "A practical guide to a beach wedding in India — when and where, the mandap on the sand, what guests need to know — with invitation wording to copy.",
    keywords: [
      "beach wedding India",
      "beach wedding invitation",
      "destination wedding invitation wording",
      "beach wedding ideas",
      "beach mandap decoration",
    ],
    published: "2026-12-07",
    updated: "2026-12-07",
    readMinutes: 7,
    related: ["digital-wedding-invitation-india", "wedding-invitation-wording-all-religions", "wedding-hashtag-ideas"],
    body: [
      {
        t: "p",
        text: "A flower mandap on the sand, a marigold aisle, the sea turning gold behind you as you take your vows — a beach wedding is one of the most beautiful ways to marry in India. It also needs more planning than a hall: the weather, the tide, the wind and your guests' travel all matter. Here is how to plan one, and how to word the invitation.",
      },
      { t: "h2", text: "Choosing the coast", id: "where" },
      {
        t: "ul",
        items: [
          "Goa — the most popular, with many resorts that host weddings on their own stretch of beach.",
          "Kerala — Kovalam and Varkala, where a beach wedding meets backwaters, sadya and Kathakali.",
          "Tamil Nadu and Puducherry — Mahabalipuram, ECR and Puducherry are an easy drive for Chennai families.",
          "Karnataka — Gokarna and the Udupi coast, for a quieter, smaller wedding.",
          "Andaman — for a very small destination wedding, with the clearest water in the country.",
        ],
      },
      {
        t: "tip",
        text: "Most beaches in India belong to the government, not the resort. A resort or venue that hosts weddings will usually arrange the permissions — ask exactly what is included before you book.",
      },
      { t: "h2", text: "Season and timing", id: "when" },
      {
        t: "ul",
        items: [
          "Go between November and February on most coasts: cool, dry and calm. Avoid the monsoon — June to September on the west coast, and October to December on the Tamil Nadu coast, when the north-east monsoon brings rain and cyclones.",
          "Plan the vows for the hour before sunset. The light is soft, it is no longer hot, and your photographs will glow.",
          "Check the tide for your date — the sand you see at noon may be under water by evening.",
          "If your muhurtham is in the morning, hold the ceremony early, before the sun is high, and keep the sunset for the reception.",
        ],
      },
      { t: "h2", text: "The mandap and decor", id: "decor" },
      {
        t: "ul",
        items: [
          "A light mandap of bamboo or metal with flowing white or blush drapes — it moves beautifully in the breeze.",
          "A flower ring arch or a marigold arch at the start of the aisle.",
          "A white runner edged with marigolds and rose petals down the aisle.",
          "String lights and lanterns for the evening; tiki torches along the edges.",
          "Weight everything down — candles in glass, drapes tied at the bottom, and no loose petals in the wind just before the pheras.",
        ],
      },
      { t: "h2", text: "What guests need to know", id: "guests" },
      {
        t: "p",
        text: "Put the practical details on the invitation, or on a page it links to. Guests coming from other cities will thank you.",
      },
      {
        t: "ul",
        items: [
          "The nearest airport or railway station, and how to reach the venue from there.",
          "Where they are staying, and any shuttle times.",
          "Dress: light fabrics, and flat sandals instead of heels on the sand.",
          "Sunscreen and sunglasses for a daytime ceremony.",
          "A rain plan — \"in case of rain, the ceremony moves to the lawn\".",
        ],
      },
      { t: "h2", text: "Beach wedding invitation wording", id: "wording" },
      {
        t: "sample",
        lang: "en",
        title: "Beach wedding — formal",
        lines: [
          "With the blessings of our elders",
          "Mr. & Mrs. Prakash Menon",
          "invite you to the wedding of their daughter",
          "Diya",
          "with Aryan, son of Mr. & Mrs. Rajiv Sharma",
          "on Saturday, 6 March 2027, at 5:00 PM",
          "on the beach at Sea Breeze Resort, Kovalam.",
          "Sundowner reception to follow.",
        ],
      },
      {
        t: "sample",
        lang: "en",
        title: "Beach wedding — casual",
        lines: [
          "Sand between our toes, our people all around —",
          "Diya & Aryan are getting married by the sea!",
          "Saturday, 6 March 2027 · Vows at sunset, 5 PM",
          "Kovalam, Kerala",
          "Dress light, bring sunglasses, leave the heels at home.",
          "Travel, stay and RSVP: [link]",
        ],
      },
      {
        t: "sample",
        lang: "ta",
        title: "கடற்கரைத் திருமணம் — தமிழ்",
        lines: [
          "அன்புடையீர்,",
          "எங்கள் அன்புச் செல்வி தியா – செல்வன் ஆர்யன் திருமணம்",
          "6 மார்ச் 2027 சனிக்கிழமை மாலை 5 மணிக்கு",
          "கோவளம் கடற்கரையில் நடைபெற உள்ளது.",
          "தாங்கள் குடும்பத்துடன் வருகை தந்து மணமக்களை வாழ்த்துமாறு அன்புடன் அழைக்கிறோம்.",
        ],
      },
      { t: "h2", text: "Save the date and WhatsApp", id: "whatsapp" },
      {
        t: "p",
        text: "For a destination wedding, send a save-the-date two to three months ahead so guests can book travel, and the full invitation about six weeks before.",
      },
      {
        t: "ul",
        items: [
          "Save the date! 🌊 Diya & Aryan, 6 March 2027, Kovalam beach. Full invitation to follow — start planning your trip!",
          "We're getting married by the sea! Vows at sunset on 6 March, Kovalam. Travel, stay, timings and RSVP — all in one link: [link]",
        ],
      },
      {
        t: "cta",
        title: "See the Beach Mandap 3D invitation",
        text: "Sheer curtains part in a ring of roses on a golden-hour beach — a marigold aisle, string lights, a flower mandap by the sea, and the couple walking down the aisle as guests scroll. Try it free.",
        href: "/invitations/wedding",
        button: "See wedding designs",
      },
    ],
    faq: [
      {
        q: "What is the best month for a beach wedding in India?",
        a: "November to February on most coasts. On the Tamil Nadu and Puducherry coast, January to March is safer, after the north-east monsoon.",
      },
      {
        q: "Can we do the pheras or the thali on the beach?",
        a: "Yes — many families hold the full ceremony in a mandap on the sand. Speak to your priest early about the havan in the wind, and keep a covered space ready in case of rain.",
      },
      {
        q: "How early should we invite guests to a beach wedding?",
        a: "Send a save-the-date two to three months ahead, and the invitation about six weeks before, with travel and stay details.",
      },
    ],
  },
];
