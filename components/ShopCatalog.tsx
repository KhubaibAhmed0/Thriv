'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronDown, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { ShopProductCard } from '@/components/ShopProductCard';
import { HomeMedia } from '@/components/home/HomeMedia';
import { shopHeroAsset } from '@/data/shop';
import type { Product } from '@/types';
import styles from './ShopCatalog.module.css';

const categories = [
  { value: 'all', label: 'All pieces' },
  { value: 'jeans', label: 'Denim' },
  { value: 'graphic-tees', label: 'Graphic tees' },
];
const quickLinks = [
  { label: 'Jeans', category: 'jeans', fit: 'all' },
  { label: 'Graphic Tees', category: 'graphic-tees', fit: 'all' },
  { label: 'Baggy', category: 'jeans', fit: 'baggy' },
  { label: 'Wide-Leg', category: 'jeans', fit: 'wide-leg' },
  { label: 'Straight-Leg', category: 'jeans', fit: 'straight-leg' },
  { label: 'Vintage Wash', category: 'jeans', fit: 'vintage-wash' },
];
const sortOptions = [
  { value: 'newest', label: 'Featured & newest' },
  { value: 'price-asc', label: 'Price low to high' },
  { value: 'price-desc', label: 'Price high to low' },
];
const fitLabel = (value: string) => value.replaceAll('-', ' ');

// Keep the server-rendered catalogue outside the query-reading Suspense boundary.
function SearchParamsBridge({ onChange }: { onChange: (search: string) => void }) {
  const params = useSearchParams();
  const search = params?.toString() ?? '';
  useEffect(() => { onChange(search); }, [onChange, search]);
  return null;
}

export function ShopCatalog({ initialProducts, initialError }: { initialProducts: Product[]; initialError: boolean }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [allProducts, setAllProducts] = useState<Product[]>(initialProducts);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(initialError ? 'error' : 'ready');
  const [attempt, setAttempt] = useState(0);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [pagination, setPagination] = useState({ query: '', count: 30 });
  const dialog = useRef<HTMLDialogElement>(null);
  const searchParams = useMemo(() => new URLSearchParams(search), [search]);

  // Initial data is server-rendered; only retry uses the product API.
  useEffect(() => {
    if (attempt === 0) return;
    const controller = new AbortController();
    fetch('/api/products', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Catalogue unavailable');
        const data = await response.json();
        if (!Array.isArray(data.products)) throw new Error('Invalid catalogue');
        if (!controller.signal.aborted) { setAllProducts(data.products); setLoadState('ready'); }
      })
      .catch(() => { if (!controller.signal.aborted) setLoadState('error'); });
    return () => controller.abort();
  }, [attempt]);

  const category = searchParams.get('category') || 'all';
  const fit = searchParams.get('subcategory') || 'all';
  const brand = searchParams.get('brand') || 'all';
  const condition = searchParams.get('condition') || 'all';
  const size = searchParams.get('size') || 'all';
  const sort = searchParams.get('sort') || 'newest';
  const query = searchParams.get('q') || '';

  const updateParams = (changes: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(changes).forEach(([key, value]) => {
      if (value === 'all' || !value) params.delete(key);
      else params.set(key, value);
    });
    const nextSearch = params.toString();
    setSearch(nextSearch);
    router.push(`/shop${nextSearch ? `?${nextSearch}` : ''}`, { scroll: false });
  };
  const reset = () => { setSearch(''); router.push('/shop', { scroll: false }); };

  const products = useMemo(() => allProducts.filter((product) => {
    const searchText = [product.name, product.brand, product.description, product.subcategory].join(' ').toLowerCase();
    return (!query || searchText.includes(query.trim().toLowerCase()))
      && (category === 'all' || product.category === category)
      && (fit === 'all' || product.subcategory === fit)
      && (brand === 'all' || product.brand === brand)
      && (condition === 'all' || product.condition === condition)
      && (size === 'all' || (product.isMerch ? product.sizes?.includes(size) : product.size === size));
  }).sort((a, b) => {
    const stockOrder = Number(a.stock <= 0) - Number(b.stock <= 0);
    if (stockOrder) return stockOrder;
    if (sort === 'price-asc') return a.price - b.price;
    if (sort === 'price-desc') return b.price - a.price;
    return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
  }), [allProducts, category, fit, brand, condition, size, sort, query]);

  const brands = [...new Set([...allProducts.map((product) => product.brand), ...(brand !== 'all' ? [brand] : [])])].sort();
  const fits = [...new Set([...allProducts.filter((product) => category === 'all' || product.category === category).map((product) => product.subcategory).filter(Boolean), ...(fit !== 'all' ? [fit] : [])])].sort();
  const sizes = [...new Set([...allProducts.flatMap((product) => product.isMerch ? product.sizes ?? [] : product.size ? [product.size] : []), ...(size !== 'all' ? [size] : [])])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const activeFilters = [
    { key: 'q', value: query, label: `Search: ${query}` },
    { key: 'brand', value: brand, label: brand },
    { key: 'subcategory', value: fit, label: fitLabel(fit) },
    { key: 'condition', value: condition, label: condition },
    { key: 'size', value: size, label: `Size ${size}` },
  ].filter((item) => item.value && item.value !== 'all');
  const hasFilters = category !== 'all' || activeFilters.length > 0;
  const visibleCount = pagination.query === search ? pagination.count : 30;
  const title = category === 'jeans' ? 'One-of-One Denim' : category === 'graphic-tees' ? 'Graphic Tees' : 'Denim & Graphic Tees';

  return (
    <div className={styles.catalog}>
      <Suspense fallback={null}><SearchParamsBridge onChange={setSearch} /></Suspense>
      <div className={styles.announcement}>Rs 200 nationwide delivery <span aria-hidden="true">|</span> <Link href="/faq">Details</Link></div>
      <section className={styles.hero} aria-labelledby="collection-heading">
        <HomeMedia asset={shopHeroAsset} label="Collection photograph" className={styles.heroMedia} sizes="100vw" preload />
        <div className={styles.heroContent}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/">Home</Link><span>/</span><Link href="/shop">Shop</Link><span>/</span></nav>
          <h1 id="collection-heading">{title}</h1>
          <div className={styles.introCopy} data-expanded={descriptionOpen}>
            <p>Discover one-of-one branded denim and in-house graphic tees. Handpicked, checked and disinfected in Karachi, with flat Rs 200 delivery across Pakistan.</p>
            <p id="collection-more" hidden={!descriptionOpen}>Every thrift piece has one fixed size and one piece available. Explore Zara, Bershka, Calvin Klein, H&amp;M and Old Navy denim, alongside Thriv&apos;s anime graphic tees. Check individual measurements before choosing your piece. All thrift sales are final.</p>
            <button type="button" aria-expanded={descriptionOpen} aria-controls="collection-more" onClick={() => setDescriptionOpen(!descriptionOpen)}>{descriptionOpen ? 'View Less' : 'View More'}</button>
          </div>
          <div className={styles.quickLinks} role="group" aria-label="Shop by category or style">
            {quickLinks.map((item) => <button key={item.label} type="button" aria-pressed={category === item.category && fit === item.fit}
              onClick={() => updateParams({ category: item.category, subcategory: item.fit })}>{item.label}</button>)}
            <button type="button" className={styles.viewAll} onClick={() => updateParams({ category: 'all', subcategory: 'all' })}>View All</button>
          </div>
        </div>
      </section>

      <div className={styles.collection}>
        <div className={styles.toolbar}>
          <p className={styles.resultCount} role="status" aria-live="polite" aria-atomic="true">{loadState === 'loading' ? 'Loading pieces…' : loadState === 'error' ? 'Collection unavailable' : `${products.length} ${products.length === 1 ? 'piece' : 'pieces'}`}</p>
          <button type="button" className={styles.filterToggle} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
            <SlidersHorizontal size={16} strokeWidth={1.2} aria-hidden="true" />Filter &amp; Sort{activeFilters.length > 0 && <span>({activeFilters.length})</span>}
          </button>
        </div>
        {activeFilters.length > 0 && <div className={styles.activeFilters} aria-label="Active filters">
          {activeFilters.map((item) => <button key={item.key} type="button" onClick={() => updateParams({ [item.key]: 'all' })} aria-label={`Remove ${item.label} filter`}><span>{item.label}</span><X size={12} aria-hidden="true" /></button>)}
          <button type="button" className={styles.reset} onClick={reset}>Clear all</button>
        </div>}
        <section aria-label="Products" aria-busy={loadState === 'loading'}>
          {loadState === 'loading' ? <div className={styles.grid} aria-hidden="true">{[0, 1, 2].map((value) => <div key={value} className={styles.skeleton} />)}</div>
            : loadState === 'error' ? <div className={styles.empty} role="alert"><h2>A little interruption.</h2><p>We couldn’t load the collection. Please try again.</p><button type="button" onClick={() => { setLoadState('loading'); setAttempt(attempt + 1); }}>Try again</button></div>
              : products.length ? <div className={styles.grid}>{products.slice(0, visibleCount).map((product, index) => <ShopProductCard key={product.id} product={product} preload={index < 3} />)}</div>
                : <div className={styles.empty}><h2>{hasFilters ? 'No pieces found' : 'Between drops'}</h2><p>{hasFilters ? 'Try another brand or fit, or clear your filters to explore the collection.' : 'Follow Thriv on Instagram for the next collection.'}</p>{hasFilters ? <button type="button" onClick={reset}>View all pieces</button> : <Link href="https://instagram.com/thriv.pk" target="_blank" rel="noopener noreferrer">Follow @thriv.pk</Link>}</div>}
        </section>
        {loadState === 'ready' && products.length > 0 && <div className={styles.pagination}>
          <p>1 – {Math.min(visibleCount, products.length)} of {products.length} pieces</p>
          {visibleCount < products.length && <><button type="button" onClick={() => setPagination({ query: search, count: visibleCount + 30 })}><Plus size={15} aria-hidden="true" />View {Math.min(30, products.length - visibleCount)} more</button><button type="button" className={styles.viewAll} onClick={() => setPagination({ query: search, count: products.length })}>View All</button></>}
        </div>}
      </div>

      <dialog ref={dialog} className={styles.drawer} aria-labelledby="shop-filter-title" onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
      }}>
        <div className={styles.drawerHeader}><h2 id="shop-filter-title">Filter &amp; Sort</h2><button type="button" onClick={() => dialog.current?.close()} aria-label="Close filters"><X size={21} strokeWidth={1.2} aria-hidden="true" /></button></div>
        <div className={styles.drawerBody}>
          <form className={styles.search} onSubmit={(event) => { event.preventDefault(); updateParams({ q: String(new FormData(event.currentTarget).get('q') ?? '').trim() }); }}>
            <label htmlFor="shop-search">Search the collection</label><div><input key={query} id="shop-search" name="q" type="search" defaultValue={query} placeholder="Jeans, graphic tees, brands…" /><button type="submit" aria-label="Search collection"><Search size={17} aria-hidden="true" /></button></div>
          </form>
          <fieldset className={styles.sort}><legend>Sort by</legend><div>{sortOptions.map((option) => <button key={option.value} type="button" aria-pressed={sort === option.value} onClick={() => updateParams({ sort: option.value })}>{option.label}</button>)}</div></fieldset>
          <details className={styles.filterSection}><summary>Category<ChevronDown size={15} aria-hidden="true" /></summary><label className="sr-only" htmlFor="shop-category">Category</label><select id="shop-category" value={category} onChange={(event) => updateParams({ category: event.target.value, subcategory: 'all' })}>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></details>
          <details className={styles.filterSection}><summary>Size<ChevronDown size={15} aria-hidden="true" /></summary><label className="sr-only" htmlFor="shop-size">Size</label><select id="shop-size" value={size} onChange={(event) => updateParams({ size: event.target.value })}><option value="all">All sizes</option>{sizes.map((value) => <option key={value} value={value}>{value}</option>)}</select></details>
          <details className={styles.filterSection}><summary>Style / fit<ChevronDown size={15} aria-hidden="true" /></summary><label className="sr-only" htmlFor="shop-fit">Style / fit</label><select id="shop-fit" value={fit} onChange={(event) => updateParams({ subcategory: event.target.value })}><option value="all">All styles &amp; fits</option>{fits.map((value) => <option key={value} value={value}>{fitLabel(value)}</option>)}</select></details>
          <details className={styles.filterSection}><summary>Brands<ChevronDown size={15} aria-hidden="true" /></summary><label className="sr-only" htmlFor="shop-brand">Brand</label><select id="shop-brand" value={brand} onChange={(event) => updateParams({ brand: event.target.value })}><option value="all">All brands</option>{brands.map((value) => <option key={value} value={value}>{value}</option>)}</select></details>
          <details className={styles.filterSection}><summary>Condition<ChevronDown size={15} aria-hidden="true" /></summary><label className="sr-only" htmlFor="shop-condition">Condition</label><select id="shop-condition" value={condition} onChange={(event) => updateParams({ condition: event.target.value })}><option value="all">All conditions</option>{['Premium', 'Excellent', 'Very Good'].map((value) => <option key={value} value={value}>{value}</option>)}</select></details>
        </div>
        <div className={styles.drawerFooter}><button type="button" className={styles.reset} onClick={reset}>Reset all</button><button type="button" className={styles.done} onClick={() => dialog.current?.close()}>Done ({products.length})</button></div>
      </dialog>
    </div>
  );
}
