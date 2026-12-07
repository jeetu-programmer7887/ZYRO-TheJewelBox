import { useEffect, useRef } from 'react'
import HeroSection from '../../Components/HeroSection'
import Cards from '../../Components/Cards'
import SkeletonCard from '../../Components/Skeleton'
import { Link } from 'react-router-dom'
import { useCategoryProducts } from '../../Utility/useProducts'
import { Reveal, PageLoader } from '../../Components/Motion'

// Shared layout for the Necklaces / Earrings / Bracelets / Rings pages.
// Products are loaded from the server one page at a time as the customer scrolls.
const CategoryPage = ({ category, heroImage, title, subtitle }) => {
  const { items, hasMore, loading, loadingMore, error, loadMore } = useCategoryProducts(category);
  const loaderRef = useRef(null);

  useEffect(() => {
    const node = loaderRef.current;
    if (!node || !hasMore || loading) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: '400px 0px' } // start loading a little before the end
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadMore]);

  return (
    <>
      <HeroSection
        bgImage={heroImage}
        title={title}
        subtitles={[subtitle]}
        topTitle={"60"}
        showTyping={true}
        showCursor={true}
        typeSpeed={40}
        backSpeed={20}
      />

      <div className="content relative">
        <Reveal className="text-center mt-20 mb-12 px-4">
          <p className="text-sm tracking-widest text-gray-400 title mb-3">BROWSE</p>
          <h1 className="text-4xl sm:text-5xl other text-(--color-gold) tracking-widest uppercase">
            {title} COLLECTION
          </h1>
        </Reveal>

        <div className="cardsContainer mx-auto w-full max-w-360 px-2 md:px-8 lg:px-6 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {items.length > 0 ? (
            items.map((item) => (
              <Cards
                key={item._id}
                product={{
                  _id: item._id,
                  id: item.slug,
                  title: item.title,
                hoverImage: item.images?.[1],
                  image: item.thumbnail || item.images?.[0],
                  price: item.price,
                  originalPrice: item.comparePrice,
                  variants: item.variants
                }}
              />
            ))
          ) : loading ? (
            Array.from({ length: 8 }).map((_, index) => <SkeletonCard key={index} />)
          ) : error ? (
            <div className="col-span-full text-center py-16">
              <p className="text-gray-500 para mb-4">Couldn't load this collection. Please check your connection and refresh.</p>
            </div>
          ) : (
            <div className="col-span-full text-center py-16">
              <p className="text-gray-500 para mb-4">No products in this collection yet.</p>
              <Link to="/new-arrivals" className="text-(--color-green) underline">Explore our new arrivals</Link>
            </div>
          )}
        </div>

        <div ref={loaderRef} className="flex flex-col items-center justify-center py-16">
          {loadingMore && (
            <PageLoader label="Discovering more jewels..." className="min-h-[20vh] zy-fade" />
          )}

          {!loadingMore && error && items.length > 0 && (
            <button onClick={loadMore} className="text-(--color-green) underline">
              Couldn't load more. Tap to try again.
            </button>
          )}

          {!loading && !loadingMore && !hasMore && items.length > 0 && (
            <div className="text-center">
              <div className="h-px w-20 bg-gray-700 mx-auto mb-4"></div>
              <p className="text-gray-500 ">You have explored the entire collection.</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default CategoryPage
