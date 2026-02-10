
import { Recipe } from './types';

export const APP_VERSION = '2.1.4';

export const INITIAL_CATEGORIES = [
  // Dietary
  'Vegan', 'Vegetarian', 'Gluten-Free', 'Keto', 'Dairy-Free', 'Low Carb', 'Healthy',
  // Meal Type
  'Breakfast', 'Brunch', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Drink',
  // Cuisine
  'Italian', 'Mexican', 'Asian', 'French', 'Mediterranean', 'Indian', 'American',
  // Main Ingredient
  'Seafood', 'Meat', 'Chicken', 'Beef', 'Pork', 'Pasta', 'Salad', 'Soup',
  // Style
  'Baking', 'Comfort Food', 'Quick Meal', 'Slow Cook', 'Spicy', 'Gourmet'
];

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: '1',
    name: 'Classic Margherita Pizza',
    description: 'The quintessential Italian pizza with a crispy crust, tangy tomato sauce, and fresh mozzarella.',
    ingredients: [
      {
        title: 'Dough',
        items: [
          { id: 'd1', name: 'Type 00 Flour', amount: 500, unit: 'g' },
          { id: 'd2', name: 'Warm Water', amount: 325, unit: 'ml' },
          { id: 'd3', name: 'Dry Yeast', amount: 7, unit: 'g' },
          { id: 'd4', name: 'Sea Salt', amount: 10, unit: 'g' }
        ]
      },
      {
        title: 'Toppings',
        items: [
          { id: 't1', name: 'San Marzano Tomatoes', amount: 400, unit: 'g' },
          { id: 't2', name: 'Fresh Mozzarella', amount: 250, unit: 'g' },
          { id: 't3', name: 'Fresh Basil', amount: 1, unit: 'bunch' },
          { id: 't4', name: 'Extra Virgin Olive Oil', amount: 2, unit: 'tbsp' }
        ]
      }
    ],
    steps: [
      {
        title: 'The Dough',
        items: [
          'Mix flour and salt in a large bowl.',
          'Dissolve yeast in warm water and let sit for 5 minutes.',
          'Combine wet and dry ingredients, knead for 10 minutes until smooth.',
          'Let rise in a warm place for 2 hours until doubled in size.'
        ]
      },
      {
        title: 'Assembly & Baking',
        items: [
          'Preheat oven to 250°C (480°F) with a pizza stone inside.',
          'Stretch dough into a thin circle on a floured surface.',
          'Spread crushed tomatoes, top with mozzarella pieces and basil.',
          'Bake for 7-10 minutes until crust is charred and cheese is bubbly.'
        ]
      }
    ],
    tags: ['Italian', 'Gourmet', 'Comfort Food'],
    rating: 5,
    notes: 'For best results, cold-ferment the dough in the fridge for 24 hours.',
    sourceType: 'manual',
    createdAt: Date.now() - 86400000 * 2,
    imageUrl: 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: '2',
    name: 'Thai Green Curry',
    description: 'An aromatic and spicy curry bursting with fresh herbs, lemongrass, and coconut milk.',
    ingredients: [
      {
        title: 'Curry Base',
        items: [
          { id: 'c1', name: 'Green Curry Paste', amount: 3, unit: 'tbsp' },
          { id: 'c2', name: 'Coconut Milk', amount: 400, unit: 'ml' },
          { id: 'c3', name: 'Chicken Thighs', amount: 500, unit: 'g' },
          { id: 'c4', name: 'Fish Sauce', amount: 2, unit: 'tbsp' }
        ]
      },
      {
        title: 'Vegetables & Garnish',
        items: [
          { id: 'v1', name: 'Bamboo Shoots', amount: 150, unit: 'g' },
          { id: 'v2', name: 'Thai Eggplant', amount: 4, unit: 'small' },
          { id: 'v3', name: 'Palm Sugar', amount: 1, unit: 'tbsp' },
          { id: 'v4', name: 'Thai Basil', amount: 1, unit: 'handful' }
        ]
      }
    ],
    steps: [
      {
        title: 'Infusion',
        items: [
          'Fry curry paste in a splash of coconut cream until fragrant.',
          'Add chicken and cook until exterior is no longer pink.',
          'Pour in remaining coconut milk and bring to a gentle simmer.'
        ]
      },
      {
        title: 'Finishing',
        items: [
          'Add eggplant and bamboo shoots, simmer for 10 minutes.',
          'Season with fish sauce and palm sugar to balance salty/sweet.',
          'Turn off heat and stir in fresh Thai basil leaves.',
          'Serve immediately over steamed jasmine rice.'
        ]
      }
    ],
    tags: ['Asian', 'Spicy', 'Dinner'],
    rating: 5,
    notes: 'Squeeze a bit of fresh lime at the end for extra brightness.',
    sourceType: 'manual',
    createdAt: Date.now() - 86400000,
    imageUrl: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: '3',
    name: 'Chocolate Molten Lava Cake',
    description: 'A decadent dessert with a rich dark chocolate exterior and a warm, gooey center.',
    ingredients: [
      {
        title: 'Batter',
        items: [
          { id: 'b1', name: 'Dark Chocolate (70%)', amount: 100, unit: 'g' },
          { id: 'b2', name: 'Unsalted Butter', amount: 100, unit: 'g' },
          { id: 'b3', name: 'Eggs', amount: 2, unit: 'whole' },
          { id: 'b4', name: 'Egg Yolks', amount: 2, unit: 'extra' },
          { id: 'b5', name: 'Sugar', amount: 50, unit: 'g' },
          { id: 'b6', name: 'All-purpose Flour', amount: 2, unit: 'tbsp' }
        ]
      }
    ],
    steps: [
      {
        title: 'Preparation',
        items: [
          'Preheat oven to 200°C (400°F). Butter and flour 4 ramekins.',
          'Melt chocolate and butter together in a double boiler until smooth.',
          'Whisk eggs, yolks, and sugar until pale and thick.'
        ]
      },
      {
        title: 'Folding & Baking',
        items: [
          'Gently fold melted chocolate into the egg mixture.',
          'Sift in flour and fold until just combined.',
          'Divide batter between ramekins.',
          'Bake for exactly 12 minutes. The sides should be firm but center soft.',
          'Let rest for 1 minute before inverting onto plates.'
        ]
      }
    ],
    tags: ['Dessert', 'Baking', 'Gourmet'],
    rating: 4,
    notes: 'Serve with a scoop of vanilla bean ice cream and fresh raspberries.',
    sourceType: 'manual',
    createdAt: Date.now(),
    imageUrl: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&q=80&w=800'
  }
];
