import HeroSection from '../Components/HeroSection'
import { Link } from 'react-router-dom'
import SkeletonCard from '../Components/Skeleton'
import Cards from '../Components/Cards'
import { useNewArrivals } from '../Utility/useProducts'
import { Reveal } from '../Components/Motion'

const NewArrivals = () => {
  const { items: newArrivals, loading: productsLoading } = useNewArrivals();

  return (
    <>
      <div className="relative">
        <HeroSection
          bgImage="/images/Banner.webp"
          title={"NEW ARRIVALS"}
          subtitles={["Fresh Pieces, Just Arrived.",
            "Discover Our Newest Treasures.",
            "Crafted to Be Worn Every Day."]}
          topTitle={"60"}
          showTyping={true}
          showCursor={true}
          typeSpeed={40}
          backSpeed={20} />
      </div>

      <div className="px-4 md:px-10 mt-12 md:mt-20 py-5">
        <Reveal className="text-center mb-8 md:mb-12">
          <p className="text-xs md:text-sm tracking-[0.2em] text-gray-400 title mb-2 md:mb-3">BROWSE</p>
          <div className="text-center font- tracking-widest text-4xl md:text-6xl w-full text-(--color-gold) font-cinzel leading-tight uppercase">
            NEW <span className='para block md:inline'>ARRIVALS COLLECTION</span>
          </div>
        </Reveal>
      </div>

      <div className="cardsContainer mx-auto w-full max-w-360 px-4 md:px-8 lg:px-6 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-20">
        {newArrivals?.length > 0 ? (
          newArrivals.map((item, index) => (
            <Cards
              key={item._id || index}
              product={{
                _id: item._id,
                id: item.slug,
                title: item.title,
                hoverImage: item.images?.[1],
                image: item.thumbnail || item.images?.[0],
                price: item.price,
                variants: item.variants,
                originalPrice: item.comparePrice
              }}
            />
          ))
        ) : productsLoading ? (
          Array.from({ length: 8 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))
        ) : (
          <div className="col-span-full text-center py-16">
            <p className="text-gray-500 para mb-4">No products in this collection yet.</p>
            <Link to="/" className="text-(--color-green) underline">Back to home</Link>
          </div>
        )}
      </div>
    </>
  )
}

export default NewArrivals