'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { Check, Heart, X } from 'lucide-react';
import type { Product } from '@/types';
import { HomeMedia } from '@/components/home/HomeMedia';
import { productAsset } from '@/data/homepage';
import { useQuickAdd } from '@/lib/useQuickAdd';
import { useWishlist } from '@/components/WishlistProvider';
import { useCart } from '@/components/CartProvider';
import { formatPrice } from '@/lib/formatPrice';
import styles from './ShopCatalog.module.css';

export function ShopProductCard({ product, preload = false }: { product: Product; preload?: boolean }) {
  const { isSaved, toggle } = useWishlist();
  const { announce } = useCart();
  const saved = isSaved(product.slug);
  const sold = product.stock <= 0;
  const { sizes, showSizePicker, setShowSizePicker, justAdded, inCart, trigger, pickSize } = useQuickAdd(product);
  const fixedInCart = !product.isMerch && inCart;
  const actionLabel = sold ? 'Sold out' : justAdded ? 'Added to bag' : fixedInCart ? 'In your bag' : 'Quick add';
  const sizePickerId = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const firstSize = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (showSizePicker) firstSize.current?.focus(); }, [showSizePicker]);
  const closeSizes = () => { setShowSizePicker(false); addButton.current?.focus(); };

  return (
    <article className={styles.product}>
      <div className={styles.photo}>
        <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`}>
          <HomeMedia asset={productAsset(product)} label="Product photograph" preload={preload} sizes="(max-width: 767px) 50vw, (max-width: 1800px) 30vw, 534px" />
        </Link>
        <button ref={addButton} className={styles.quickAdd} type="button" onClick={trigger} disabled={sold || fixedInCart}
          aria-expanded={product.isMerch && sizes.length > 1 ? showSizePicker : undefined}
          aria-controls={showSizePicker ? sizePickerId : undefined} aria-label={`${actionLabel} — ${product.name}`}>
          {justAdded && <Check size={14} aria-hidden="true" />}{actionLabel}
        </button>
      </div>
      <div className={styles.productInfo}>
        <h2><Link href={`/product/${product.slug}`}>{product.name}</Link></h2>
        <button type="button" className={styles.save} aria-pressed={saved} aria-label={`${saved ? 'Unsave' : 'Save'} ${product.name}`}
          onClick={() => { toggle(product.slug); announce(`${product.name} ${saved ? 'removed from' : 'added to'} saved pieces`); }}>
          <Heart size={20} strokeWidth={1.4} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
        <p className={styles.brand}>{product.brand}</p>
        <p className={styles.price}>{formatPrice(product.price)}</p>
        <p className={styles.fact}>{sold ? 'Sold out' : product.isMerch ? 'In-house graphic tee' : 'One of one'}<br />{product.isMerch ? (product.sizes?.join(' / ') || 'See product for sizing') : product.size ? `Size ${product.size} · ${product.condition}` : product.condition}</p>
        {Boolean(product.colors?.length) && <div className={styles.swatches} aria-label="Product colours">
          {product.colors!.map((color, index) => <span key={`${color}-${index}`} style={{ backgroundColor: color }} />)}
        </div>}
      </div>
      {showSizePicker && !sold && <div id={sizePickerId} className={styles.sizePicker} role="group" aria-label={`Choose a size for ${product.name}`}
        onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); closeSizes(); } }}>
        <div><span>Choose your size</span><button type="button" onClick={closeSizes} aria-label="Close size choices"><X size={15} aria-hidden="true" /></button></div>
        <div>{sizes.map((size, index) => <button ref={index === 0 ? firstSize : undefined} type="button" key={size} onClick={() => { pickSize(size); addButton.current?.focus(); }} aria-label={`Add ${product.name}, size ${size}`}>{size}</button>)}</div>
      </div>}
    </article>
  );
}
