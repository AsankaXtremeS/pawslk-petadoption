// Built-in articles at /articles/:slug (static pages): answers to common questions, each linking to
// the listings. English for now (the page tells si/ta readers so). Keep advice
// general and point to a vet for anything medical.

export type StaticArticleBlock =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean };

export interface StaticArticleSection {
  heading: string;
  blocks: StaticArticleBlock[];
}

export interface StaticArticle {
  slug: string;
  title: string;
  /** Meta description and the summary on /articles (≤155 characters). */
  description: string;
  /** ISO date of the last content change (Article schema + "Updated" line). */
  updated: string;
  sections: StaticArticleSection[];
  /** Listing pages to send readers to at the end. */
  links: { to: string; label: string }[];
}

const p = (text: string): StaticArticleBlock => ({ type: 'p', text });
const ul = (...items: string[]): StaticArticleBlock => ({ type: 'list', items });
const ol = (...items: string[]): StaticArticleBlock => ({ type: 'list', items, ordered: true });

export const STATIC_ARTICLES: StaticArticle[] = [
  {
    slug: 'how-to-adopt-a-dog-in-sri-lanka',
    title: 'How to Adopt a Dog in Sri Lanka',
    description:
      'A step-by-step guide to adopting a dog or puppy in Sri Lanka: choosing a dog, meeting the owner, the first vet visit and settling in at home.',
    updated: '2026-12-15',
    sections: [
      {
        heading: 'Adoption on PawConnect is free',
        blocks: [
          p('Every dog on PawConnect is posted by a local owner or rescuer who wants to find it a good home. There is no fee and no middleman: you contact the person who posted the dog directly, ask your questions and arrange to meet.'),
        ],
      },
      {
        heading: '1. Decide what kind of dog fits your home',
        blocks: [
          p('Before you browse, think about your space, your time and your family. A few honest answers now prevent a dog being given up later.'),
          ul(
            'Puppies need training, several meals a day and a lot of attention. An adult dog is often calmer and its personality is already known.',
            'Larger, active dogs need a secure garden or regular long walks.',
            'If you rent, check that your landlord allows pets.',
            'Think about who will look after the dog when you travel.',
          ),
        ],
      },
      {
        heading: '2. Browse dogs near you',
        blocks: [
          p('Open the dogs for adoption page and pick your district to see dogs close to you. Each post has photos, the location and a description from the person who posted it. Many are rescued Sri Lankan street puppies, which usually grow into hardy, loyal companions.'),
        ],
      },
      {
        heading: '3. Contact the owner and ask questions',
        blocks: [
          ul(
            'How old is the dog, and is it a male or female?',
            'Has it been vaccinated, dewormed or sterilised?',
            'How does it behave with children, other dogs and cats?',
            'Why does it need a new home?',
          ),
          p('Meet the dog in person before you decide, ideally somewhere it is relaxed. Bring everyone who lives with you if you can.'),
        ],
      },
      {
        heading: '4. Bring your dog home',
        blocks: [
          ul(
            'Prepare a bed, food and water bowls, a collar with your phone number and a lead.',
            'Keep the first days quiet so the dog can get used to its new family.',
            'Make sure the gate and fence are secure: new dogs sometimes try to find their way back.',
          ),
        ],
      },
      {
        heading: '5. Visit a vet in the first week',
        blocks: [
          p('A vet can check the dog’s health, plan its vaccinations (including rabies) and deworming, and advise on sterilisation. Sterilising your dog prevents unwanted litters and helps reduce the number of street dogs.'),
        ],
      },
    ],
    links: [
      { to: '/adopt/dogs', label: 'Dogs and puppies for adoption' },
      { to: '/animals', label: 'All pets for adoption' },
    ],
  },
  {
    slug: 'found-a-stray-dog-or-cat',
    title: 'Found a Stray Dog or Cat? What to Do',
    description:
      'Found a stray, injured or lost-looking dog or cat in Sri Lanka? How to stay safe, check if it is someone’s pet, get help and find it a home.',
    updated: '2026-12-15',
    sections: [
      {
        heading: 'Keep yourself and the animal safe',
        blocks: [
          p('A frightened or injured animal may bite or scratch, even if it is usually friendly. Approach slowly, speak calmly and let it come to you. Never put your face close to an animal you do not know. If it is near a busy road, guide traffic away rather than chasing the animal.'),
        ],
      },
      {
        heading: 'Is it lost, or living on the street?',
        blocks: [
          p('A collar, a clean coat, or a dog that is friendly and well fed may mean the animal is someone’s pet that has wandered off.'),
          ul(
            'Check the lost pets page for your district: the owner may already be looking.',
            'Ask neighbours, nearby shops and the three-wheeler drivers in the area.',
            'Post it as a found pet so the owner can find it.',
          ),
        ],
      },
      {
        heading: 'If it is injured or sick',
        blocks: [
          p('Take it to the nearest vet or animal clinic if you safely can, or contact a local animal rescue group. Give it water and a quiet, shaded place while you get help. Do not give it human medicine.'),
        ],
      },
      {
        heading: 'Helping a healthy stray find a home',
        blocks: [
          ol(
            'Take a few clear photos in daylight, showing the face and the whole body.',
            'Note where you found it and anything you know: age, sex and how it behaves with people.',
            'Post it on PawConnect as a stray. It is free, and people nearby can contact you directly.',
            'If you can, keep it safe or feed it until a new family is found.',
          ),
          p('Puppies and kittens without their mother need help quickly: they need warmth and frequent feeding. A vet can tell you their age and what to feed them.'),
        ],
      },
    ],
    links: [
      { to: '/report', label: 'Report a stray (free)' },
      { to: '/lost-pets', label: 'Lost pet alerts' },
    ],
  },
  {
    slug: 'lost-pet-checklist',
    title: 'Lost Your Dog or Cat? A Checklist',
    description:
      'Lost a dog or cat in Sri Lanka? What to do in the first hours and days to bring your pet home: searching, posting an alert and asking neighbours.',
    updated: '2026-12-15',
    sections: [
      {
        heading: 'In the first hours',
        blocks: [
          ol(
            'Search your house, garden and street first. Cats often hide nearby, under cars or in roofs and drains, and stay silent when scared.',
            'Walk the area calling your pet’s name, especially in the early morning and evening when it is quiet.',
            'Leave something that smells of home, like its bed or your worn T-shirt, outside your gate.',
            'Tell your neighbours, nearby shops and three-wheeler drivers, and show them a photo.',
          ),
        ],
      },
      {
        heading: 'Post a lost pet alert',
        blocks: [
          p('Post your pet on PawConnect as lost. It is free and shows up for people in your district. Include:'),
          ul(
            'Several clear, recent photos.',
            'Where and when it went missing.',
            'Its name, colour, collar and any marks that make it easy to recognise.',
            'A phone number where you can be reached at any time.',
          ),
          p('Share the post on WhatsApp groups and social media for your area.'),
        ],
      },
      {
        heading: 'Keep looking',
        blocks: [
          ul(
            'Check the lost and found pets page for your district every day: someone may have posted your pet as found.',
            'Visit or call vets and animal clinics nearby in case someone brought your pet in.',
            'Put up posters with a photo and your number near where it was lost.',
            'Many pets are found days or weeks later, so don’t give up.',
          ),
        ],
      },
      {
        heading: 'When your pet is home',
        blocks: [
          p('Mark your post as reunited so people stop searching, and thank everyone who helped. A collar with your phone number makes it much easier for people to bring your pet back if it ever wanders off again.'),
        ],
      },
    ],
    links: [
      { to: '/report?type=lost', label: 'Post a lost pet alert (free)' },
      { to: '/lost-pets', label: 'Lost and found pets' },
    ],
  },
  {
    slug: 'puppy-and-kitten-vaccinations',
    title: 'Puppy and Kitten Vaccinations: What to Know',
    description:
      'Why puppies and kittens need vaccinations and deworming, when the first vet visit should be, and why rabies vaccination matters in Sri Lanka.',
    updated: '2026-12-15',
    sections: [
      {
        heading: 'Why vaccinations matter',
        blocks: [
          p('Vaccinations protect your pet from serious diseases that spread easily between animals, such as parvovirus and distemper in dogs, and cat flu and panleukopenia in cats. Many of these are common where there are a lot of street animals, and they can be fatal for young puppies and kittens.'),
        ],
      },
      {
        heading: 'Rabies',
        blocks: [
          p('Rabies is present in Sri Lanka and is almost always fatal once symptoms appear, for animals and for people. Vaccinating dogs and cats against rabies protects your pet, your family and your neighbours. Ask your vet when your pet should get its rabies vaccine and its boosters.'),
          p('If you are bitten or scratched by any animal, wash the wound with soap and running water for several minutes and see a doctor the same day.'),
        ],
      },
      {
        heading: 'When to start',
        blocks: [
          p('Puppies and kittens usually get their first vaccinations at a few weeks old, followed by a series of boosters, and then regular boosters as adults. The exact schedule depends on the vaccine and your pet’s age and health, so your vet will set it for you. Keep the vaccination card your vet gives you: you may need it for boarding, travel or the next owner.'),
        ],
      },
      {
        heading: 'Deworming and other care',
        blocks: [
          ul(
            'Puppies and kittens are often born with worms and need deworming from an early age. Your vet will advise how often.',
            'Ask about tick and flea control, which is important in Sri Lanka’s climate.',
            'Sterilisation keeps your pet healthier and prevents unwanted litters. Ask your vet about the right age.',
          ),
        ],
      },
      {
        heading: 'Adopting? Ask what has been done',
        blocks: [
          p('When you adopt, ask the owner or rescuer which vaccinations and deworming the pet has had, and bring any vaccination card to your first vet visit. If nothing is known, your vet can start a fresh schedule.'),
          p('This article is general information, not veterinary advice. Always follow your vet’s recommendations for your pet.'),
        ],
      },
    ],
    links: [
      { to: '/adopt/dogs', label: 'Puppies for adoption' },
      { to: '/adopt/cats', label: 'Kittens for adoption' },
    ],
  },
  {
    slug: 'cat-adoption-tips',
    title: 'Adopting a Cat or Kitten: Tips for a Good Start',
    description:
      'Tips for adopting a cat or kitten in Sri Lanka: what to prepare, the first days at home, litter training, food and keeping your cat safe.',
    updated: '2026-12-15',
    sections: [
      {
        heading: 'Kitten or adult cat?',
        blocks: [
          p('Kittens are playful and need a lot of attention, supervision and frequent small meals. Adult cats are usually calmer, already litter trained and their personality is known, which makes them a great choice for busy homes or older people.'),
        ],
      },
      {
        heading: 'What to prepare',
        blocks: [
          ul(
            'A litter tray with sand or cat litter, in a quiet corner away from the food.',
            'Food and water bowls. Fresh water should always be available.',
            'A small box or bed where the cat can hide and feel safe.',
            'A carrier or ventilated box for trips to the vet.',
          ),
        ],
      },
      {
        heading: 'The first days at home',
        blocks: [
          p('Start your cat in one quiet room with its litter tray, food, water and a hiding place. Let it come out and explore when it is ready. It is normal for a new cat to hide for a day or two. Introduce other pets slowly, a little at a time.'),
          p('Keep new cats indoors for at least the first few weeks so they learn that your house is home. Cats that go outside are at risk from traffic, dogs and getting lost.'),
        ],
      },
      {
        heading: 'Food and health',
        blocks: [
          ul(
            'Feed a diet made for cats. Kittens need kitten food and several meals a day.',
            'Cow’s milk often upsets cats’ stomachs; water is the best drink.',
            'Visit a vet in the first week for a check-up, vaccinations and deworming, and ask about sterilisation.',
          ),
        ],
      },
    ],
    links: [
      { to: '/adopt/cats', label: 'Cats and kittens for adoption' },
      { to: '/animals', label: 'All pets for adoption' },
    ],
  },
];

export const findStaticArticle = (slug: string | undefined) => STATIC_ARTICLES.find((a) => a.slug === slug);

/** All the text of a built-in article (for the reading time). */
export const staticArticleText = (a: StaticArticle) =>
  [a.title, a.description, ...a.sections.flatMap((s) => [s.heading, ...s.blocks.flatMap((b) => (b.type === 'p' ? [b.text] : b.items))])].join(' ');
