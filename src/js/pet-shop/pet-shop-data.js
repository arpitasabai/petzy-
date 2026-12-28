/* PETZY Pet Shop UI Metadata & Wishlist Helpers (Milestone 4) */
import { getWishlistIds, toggleWishlistItem } from '../services/shop-state.js';

export { getWishlistIds };

export function toggleWishlistId(productId) {
  return toggleWishlistItem(productId);
}

export const petShopData = {
  hero: {
    title: 'Everything They Need, All in One Place.',
    subtitle:
      'Discover quality food, playful toys and everyday essentials for your beloved companions.',
    ctaText: 'Explore Pet Shop',
    image: '/images/pet-shop-hero-banner.jpg',
    imageAlt: 'Dog and cat with pet food bags, bowls, and toys on a warm cream background'
  },

  shopByPet: [
    {
      id: 'dogs',
      name: 'Dogs',
      tagline: 'Nutrition, chews & gear',
      itemCount: '120+ Products',
      image:
        'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=700&q=80',
      accent: 'sage'
    },
    {
      id: 'cats',
      name: 'Cats',
      tagline: 'Treats, towers & litter',
      itemCount: '95+ Products',
      image:
        'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=700&q=80',
      accent: 'coral'
    },
    {
      id: 'birds',
      name: 'Birds',
      tagline: 'Seeds, perches & cages',
      itemCount: '48+ Products',
      image:
        'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=700&q=80',
      accent: 'yellow'
    },
    {
      id: 'small-animals',
      name: 'Small Animals',
      tagline: 'Hay, habitats & bedding',
      itemCount: '54+ Products',
      image:
        'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=700&q=80',
      accent: 'sage'
    },
    {
      id: 'fish',
      name: 'Fish',
      tagline: 'Aquariums, flakes & care',
      itemCount: '62+ Products',
      image:
        'https://images.unsplash.com/photo-1522069169874-c58ec4b76be5?auto=format&fit=crop&w=700&q=80',
      accent: 'teal'
    }
  ],

  shopByCategory: [
    {
      id: 'food-treats',
      name: 'Food & Treats',
      description: 'Wholesome kibble, wet meals & natural training treats',
      icon: 'fa-solid fa-bone',
      image:
        'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'toys-accessories',
      name: 'Toys & Accessories',
      description: 'Interactive puzzles, leashes, collars & chew toys',
      icon: 'fa-solid fa-baseball',
      image:
        'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grooming-hygiene',
      name: 'Grooming & Hygiene',
      description: 'Gentle botanical shampoos, brushes & coat care',
      icon: 'fa-solid fa-pump-soap',
      image:
        'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'beds-furniture',
      name: 'Beds & Furniture',
      description: 'Orthopedic loungers, cat trees & cozy hideaways',
      icon: 'fa-solid fa-couch',
      image:
        'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'healthcare-essentials',
      name: 'Healthcare Essentials',
      description: 'Daily vitamins, dental chews & first-aid kits',
      icon: 'fa-solid fa-kit-medical',
      image:
        'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=700&q=80'
    }
  ],

  specialOffers: {
    badge: 'Limited Time Pet Shop Deals',
    title: 'Save Up to 30% on Vet-Recommended Wellness Bundles',
    description:
      'Stock up on nutrition, grooming, and daily healthcare essentials. Enjoy complimentary delivery on orders over ₹999 and exclusive savings for PETZY pet parents.',
    highlights: [
      {
        code: 'PAW20',
        title: '20% Off First Shop Order',
        subtitle: 'Valid on all Food & Treats'
      },
      {
        code: 'BUNDLE30',
        title: 'Up to 30% Off Care Kits',
        subtitle: 'Grooming + Dental Combos'
      },
      {
        code: 'FREESHIP',
        title: 'Free Express Delivery',
        subtitle: 'On orders above ₹999'
      }
    ],
    image:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Two happy dogs running outdoors'
  }
};
