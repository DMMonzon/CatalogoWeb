import { useMemo } from 'react';
import { Product, StoreConfig, StoryHighlight } from '../types';
import { ProductVisual } from './ProductVisual';

interface StoriesBarProps {
  store: StoreConfig;
  viewedIds: string[];
  onOpenStory: (stories: StoryHighlight[], startIndex: number) => void;
}

export function buildStoreStories(store: StoreConfig): StoryHighlight[] {
  const products = store.products;
  if (products.length === 0) return [];

  const used = new Set<string>();
  const pick = (
    predicate: (p: Product) => boolean,
    fallbackPredicate?: (p: Product) => boolean
  ): Product | undefined => {
    const first = products.find((p) => !used.has(p.id) && predicate(p));
    if (first) {
      used.add(first.id);
      return first;
    }
    if (fallbackPredicate) {
      const second = products.find((p) => !used.has(p.id) && fallbackPredicate(p));
      if (second) {
        used.add(second.id);
        return second;
      }
    }
    const anyLeft = products.find((p) => !used.has(p.id));
    if (anyLeft) {
      used.add(anyLeft.id);
      return anyLeft;
    }
    return undefined;
  };

  const result: StoryHighlight[] = [];

  const ofertas = pick(
    (p) =>
      p.inStock &&
      Boolean(p.badge && /oferta|más vendido/i.test(p.badge)),
    (p) => p.inStock && p.priceMode !== 'consult'
  );
  if (ofertas) {
    result.push({
      id: `${store.id}-story-ofertas`,
      label: 'Ofertas hoy',
      tag: store.transferDiscountPercent > 0 ? `${store.transferDiscountPercent}% OFF` : 'Oferta',
      productId: ofertas.id,
      accentNote: 'Precio especial pagando por transferencia o efectivo',
    });
  }

  const ingresos = pick(
    (p) => p.inStock && Boolean(p.badge && /nuevo/i.test(p.badge)),
    (p) => p.inStock && Boolean(p.imageUrl)
  );
  if (ingresos) {
    result.push({
      id: `${store.id}-story-ingresos`,
      label: 'Ingresos',
      tag: 'Nuevo',
      productId: ingresos.id,
      accentNote: 'Recién llegado al local · Stock disponible',
    });
  }

  const combos = pick(
    (p) =>
      p.inStock &&
      (Boolean(p.badge && /combo/i.test(p.badge)) ||
        /combo|kit/i.test(p.title)),
    (p) => p.inStock && p.variants.length > 0
  );
  if (combos) {
    result.push({
      id: `${store.id}-story-combos`,
      label: 'Combos',
      tag: 'Destacado',
      productId: combos.id,
      accentNote: 'Elegí tu opción y sumalo directo al pedido',
    });
  }

  const ultimos = pick(
    (p) => Boolean(p.badge && /últim/i.test(p.badge)),
    (p) => p.inStock
  );
  if (ultimos) {
    result.push({
      id: `${store.id}-story-ultimos`,
      label: 'Últimos',
      tag: 'Últimas u.',
      productId: ultimos.id,
      accentNote: 'Últimas unidades disponibles en stock',
    });
  }

  return result;
}

export function StoriesBar({
  store,
  viewedIds,
  onOpenStory,
}: StoriesBarProps) {
  const stories = useMemo(() => buildStoreStories(store), [store]);

  if (stories.length === 0) return null;

  return (
    <section aria-label="Destacados en historias" className="-mx-4 px-4">
      <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar py-0.5">
        {stories.map((story, idx) => {
          const product = store.products.find((p) => p.id === story.productId);
          if (!product) return null;
          const isViewed = viewedIds.includes(story.id);

          return (
            <button
              key={story.id}
              type="button"
              onClick={() => onOpenStory(stories, idx)}
              className="flex flex-col items-center gap-1.5 shrink-0 w-[72px] group cursor-pointer focus:outline-none"
            >
              <div
                className="p-[2.5px] rounded-full transition-transform duration-150 group-active:scale-95"
                style={{
                  background: isViewed
                    ? 'var(--app-border-strong)'
                    : 'var(--brand-primary)',
                }}
              >
                <div
                  className="p-[2px] rounded-full"
                  style={{ backgroundColor: 'var(--app-canvas)' }}
                >
                  <div className="w-[58px] h-[58px] rounded-full overflow-hidden">
                    <ProductVisual
                      imageUrl={product.images?.[0] ?? product.imageUrl}
                      visualPreset={product.visualPreset}
                      alt={story.label}
                      brandColor={store.primaryColor}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>

              <span
                className="text-[11px] font-semibold leading-tight text-center truncate w-full"
                style={{
                  color: isViewed ? 'var(--app-ink-muted)' : 'var(--app-ink)',
                }}
              >
                {story.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
