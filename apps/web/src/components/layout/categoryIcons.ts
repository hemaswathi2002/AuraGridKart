import { BookOpen, CookingPot, Dumbbell, Footprints, Puzzle, Shirt, Smartphone, Sparkles, Tag } from 'lucide-react';

const icons = {
  electronics: Smartphone, fashion: Shirt, footwear: Footprints, 'home-kitchen': CookingPot,
  beauty: Sparkles, 'sports-fitness': Dumbbell, books: BookOpen, 'toys-games': Puzzle,
};
export const categoryIcon = (slug: string) => icons[slug as keyof typeof icons] ?? Tag;
