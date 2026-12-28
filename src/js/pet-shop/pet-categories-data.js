/* PETZY Pet Shop Pet-Specific Category Landing Data */

export const petSelectionList = [
  { id: 'dogs', label: 'Dogs', route: '/pet-shop/shop-by-pet/dogs' },
  { id: 'cats', label: 'Cats', route: '/pet-shop/shop-by-pet/cats' },
  { id: 'birds', label: 'Birds', route: '/pet-shop/shop-by-pet/birds' },
  { id: 'small-pets', label: 'Small Pets', route: '/pet-shop/shop-by-pet/small-pets' },
  { id: 'fish', label: 'Fish', route: '/pet-shop/shop-by-pet/fish' }
];

export const petBannersByPet = {
  dogs: {
    badge: 'Shop by Pet • Dogs',
    title: 'Everything Your Dog Loves.',
    subtitle:
      'Wholesome nutrition, durable chew toys, orthopedic beds, and everyday essentials for happy tails.',
    ctaText: 'Browse Dog Categories',
    image: '/images/dog-category-banner.jpg',
    imageAlt: 'Happy Golden Retriever with dog food bag, kibble bowl, rope toy, ball, and leash'
  },
  cats: {
    badge: 'Shop by Pet • Cats',
    title: 'Purr-fect Essentials for Every Cat.',
    subtitle:
      'Savory meals, interactive teasers, cozy hideaways, and gentle grooming care for your feline friend.',
    ctaText: 'Browse Cat Categories',
    image:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Curious cat looking at camera'
  },
  birds: {
    badge: 'Shop by Pet • Birds',
    title: 'Bright Care for Feathered Friends.',
    subtitle:
      'Nutrient-rich seed blends, natural perches, spacious cages, and enriching toys for every bird.',
    ctaText: 'Browse Bird Categories',
    image:
      'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Colorful parrot perched'
  },
  'small-pets': {
    badge: 'Shop by Pet • Small Pets',
    title: 'Cozy Habitats for Small Pets.',
    subtitle:
      'Organic hay, soft bedding, safe hideouts, and playful accessories for rabbits, hamsters & guinea pigs.',
    ctaText: 'Browse Small Pet Categories',
    image:
      'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Cute white rabbit'
  },
  fish: {
    badge: 'Shop by Pet • Fish',
    title: 'Vibrant Aquatics & Clear Water Care.',
    subtitle:
      'Balanced fish nutrition, sleek tanks, quiet filters, LED lighting, and water care essentials.',
    ctaText: 'Browse Fish Categories',
    image:
      'https://images.unsplash.com/photo-1522069169874-c58ec4b76be5?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Vibrant goldfish swimming'
  }
};

export const petCategoriesByPet = {
  dogs: [
    {
      id: 'food-treats',
      name: 'Food & Treats',
      image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'toys-accessories',
      name: 'Toys & Accessories',
      image: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grooming-hygiene',
      name: 'Grooming & Hygiene',
      image: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'beds-furniture',
      name: 'Beds & Furniture',
      image: 'https://images.unsplash.com/photo-1591946614720-90a587da4a36?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'healthcare-essentials',
      name: 'Healthcare Essentials',
      image: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'collars-leashes-more',
      name: 'Collars, Leashes & More',
      image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=700&q=80'
    }
  ],

  cats: [
    {
      id: 'cat-food-treats',
      name: 'Cat Food & Treats',
      image: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'toys-accessories',
      name: 'Toys & Accessories',
      image: 'https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grooming-hygiene',
      name: 'Grooming & Hygiene',
      image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'beds-furniture',
      name: 'Beds & Furniture',
      image: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'healthcare-essentials',
      name: 'Healthcare Essentials',
      image: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'litter-accessories',
      name: 'Litter & Accessories',
      image: 'https://images.unsplash.com/photo-1533738363-b7f5aef12965?auto=format&fit=crop&w=700&q=80'
    }
  ],

  birds: [
    {
      id: 'bird-food-treats',
      name: 'Bird Food & Treats',
      image: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'cages-accessories',
      name: 'Cages & Accessories',
      image: 'https://images.unsplash.com/photo-1522858547137-f1dcec554f55?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'toys-perches',
      name: 'Toys & Perches',
      image: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grooming-hygiene',
      name: 'Grooming & Hygiene',
      image: 'https://images.unsplash.com/photo-1555169062-013468b47731?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'healthcare-essentials',
      name: 'Healthcare Essentials',
      image: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'feeding-accessories',
      name: 'Feeding Accessories',
      image: 'https://images.unsplash.com/photo-1520808663317-647b476a81b9?auto=format&fit=crop&w=700&q=80'
    }
  ],

  'small-pets': [
    {
      id: 'food-treats',
      name: 'Food & Treats',
      image: 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'habitats-cages',
      name: 'Habitats & Cages',
      image: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'toys-accessories',
      name: 'Toys & Accessories',
      image: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'bedding-furniture',
      name: 'Bedding & Furniture',
      image: 'https://images.unsplash.com/photo-1589952283406-b53a7d1347e8?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'healthcare-essentials',
      name: 'Healthcare Essentials',
      image: 'https://images.unsplash.com/photo-1535241749838-299277b6305f?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'feeding-accessories',
      name: 'Feeding Accessories',
      image: 'https://images.unsplash.com/photo-1518796745738-41048802f99a?auto=format&fit=crop&w=700&q=80'
    }
  ],

  fish: [
    {
      id: 'fish-food',
      name: 'Fish Food',
      image: 'https://images.unsplash.com/photo-1522069169874-c58ec4b76be5?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'aquariums-tanks',
      name: 'Aquariums & Tanks',
      image: 'https://images.unsplash.com/photo-1520301255226-bf5f144451c1?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'filters-pumps',
      name: 'Filters & Pumps',
      image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'lighting',
      name: 'Lighting',
      image: 'https://images.unsplash.com/photo-1535591273668-578e31182c4f?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'water-care',
      name: 'Water Care',
      image: 'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'aquarium-accessories',
      name: 'Aquarium Accessories',
      image: 'https://images.unsplash.com/photo-1571752726703-5e7d1f6a986d?auto=format&fit=crop&w=700&q=80'
    }
  ]
};

export const categoryBannersBySlug = {
  'food-treats': {
    variant: 'food',
    heading: 'Good Food. Happier Pets.',
    subtitle:
      'Wholesome kibble, savory wet meals, and natural treats crafted for dogs, cats, birds, and rabbits.',
    ctaText: 'Browse Food & Treats',
    primaryImage:
      'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=900&q=80',
    primaryAlt: 'Nutritious pet food bowls and kibble',
    secondaryImage:
      'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=700&q=80',
    secondaryAlt: 'Cat enjoying mealtime',
    accentImage:
      'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=600&q=80',
    accentAlt: 'Rabbit with fresh greens'
  },
  'toys-accessories': {
    variant: 'toys',
    heading: 'Let the Playtime Begin!',
    subtitle:
      'Durable chew ropes, interactive teasers, bouncy balls, and everyday collars & leashes for active companions.',
    ctaText: 'Browse Toys & Accessories',
    primaryImage:
      'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=900&q=80',
    primaryAlt: 'Energetic dog playing with toy',
    secondaryImage:
      'https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=700&q=80',
    secondaryAlt: 'Playful cat with feather teaser',
    accentImage:
      'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=600&q=80',
    accentAlt: 'Dog with collar and outdoor gear'
  },
  'grooming-hygiene': {
    variant: 'grooming',
    heading: 'A Little Care Goes a Long Way.',
    subtitle:
      'Gentle botanical shampoos, soft brushes, bath towels, and coat care for fresh, happy pets.',
    ctaText: 'Browse Grooming & Hygiene',
    primaryImage:
      'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=80',
    primaryAlt: 'Freshly groomed happy dog in bath towel',
    secondaryImage:
      'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?auto=format&fit=crop&w=700&q=80',
    secondaryAlt: 'Clean coat and gentle pet grooming care',
    accentImage:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80',
    accentAlt: 'Clean healthy cat'
  },
  'beds-furniture': {
    variant: 'beds',
    heading: 'Their Own Little Happy Place.',
    subtitle:
      'Plush orthopedic loungers, cozy cat caves, and stylish pet furniture made for deep, restful naps.',
    ctaText: 'Browse Beds & Furniture',
    primaryImage:
      'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=900&q=80',
    primaryAlt: 'Cozy pet relaxing on soft bed',
    secondaryImage:
      'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=700&q=80',
    secondaryAlt: 'Cat curled up on comfortable cushion',
    accentImage:
      'https://images.unsplash.com/photo-1591946614720-90a587da4a36?auto=format&fit=crop&w=600&q=80',
    accentAlt: 'Dog resting on orthopedic pet lounge'
  },
  'healthcare-essentials': {
    variant: 'healthcare',
    heading: 'Because Their Health Matters.',
    subtitle:
      'Vet-trusted daily vitamins, dental chews, joint support, and first-aid essentials for lifelong wellness.',
    ctaText: 'Browse Healthcare Essentials',
    primaryImage:
      'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=900&q=80',
    primaryAlt: 'Compassionate veterinarian caring for pet',
    secondaryImage:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=700&q=80',
    secondaryAlt: 'Healthy active dogs outdoors',
    accentImage:
      'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=80',
    accentAlt: 'Healthy bright-eyed cat'
  }
};

export function normalizePetId(slug) {
  if (!slug || slug === 'all') return 'all';
  if (slug === 'dogs') return 'dogs';
  if (slug === 'small-animals' || slug === 'small-pets') return 'small-pets';
  return petCategoriesByPet[slug] ? slug : 'all';
}

export const petFilterTabs = [
  { id: 'all', label: 'All Pets' },
  ...petSelectionList.map(({ id, label }) => ({ id, label }))
];

export function filterProductsByPet(products, petId) {
  if (!petId || petId === 'all') return products;
  const keywordMap = {
    dogs: 'dogs',
    cats: 'cats',
    birds: 'birds',
    'small-pets': 'small animals',
    'small-animals': 'small animals',
    fish: 'fish'
  };
  const keyword = keywordMap[petId] || petId.toLowerCase();
  return products.filter((p) => (p.petType || '').toLowerCase().includes(keyword));
}
