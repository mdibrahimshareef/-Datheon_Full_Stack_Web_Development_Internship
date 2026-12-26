import { Cpu, Gem, LayoutGrid, Shirt } from 'lucide-react';
import type { CategoryFilter } from '../../types/product.types';
import styles from './FeaturedCategories.module.css';

interface FeaturedCategoriesProps {
  activeCategory: CategoryFilter;
  categoryCounts: Record<CategoryFilter, number>;
  onSelectCategory: (category: CategoryFilter) => void;
}

const CATEGORY_CARDS: Array<{
  id: CategoryFilter;
  title: string;
  subtitle: string;
  icon: typeof LayoutGrid;
}> = [
  {
    id: 'All',
    title: 'All Essentials',
    subtitle: 'Full live catalog',
    icon: LayoutGrid,
  },
  {
    id: 'Electronics',
    title: 'Electronics',
    subtitle: 'Storage, monitors & hardware',
    icon: Cpu,
  },
  {
    id: 'Jewelry',
    title: 'Jewelry',
    subtitle: 'Rings, bracelets & fine pieces',
    icon: Gem,
  },
  {
    id: 'Clothing',
    title: 'Clothing',
    subtitle: "Men's & Women's apparel",
    icon: Shirt,
  },
];

export function FeaturedCategories({
  activeCategory,
  categoryCounts,
  onSelectCategory,
}: FeaturedCategoriesProps) {
  return (
    <section className={styles.section} aria-labelledby="featured-categories-heading">
      <div className="container">
        <div className={styles.header}>
          <h2 id="featured-categories-heading" className={styles.heading}>
            Featured Categories
          </h2>
          <p className={styles.caption}>Jump directly into a department</p>
        </div>

        <div className={styles.grid}>
          {CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            const isActive = activeCategory === card.id;
            const count = categoryCounts[card.id] ?? 0;

            return (
              <button
                key={card.id}
                type="button"
                className={`${styles.card} ${isActive ? styles.cardActive : ''}`}
                aria-pressed={isActive}
                onClick={() => onSelectCategory(card.id)}
              >
                <span className={styles.iconBox} aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className={styles.cardBody}>
                  <span className={styles.cardTitle}>{card.title}</span>
                  <span className={styles.cardSubtitle}>{card.subtitle}</span>
                </span>
                <span className={`${styles.countPill} tabular-nums`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
