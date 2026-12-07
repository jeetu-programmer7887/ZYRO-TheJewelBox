import React, { useContext } from 'react';
import { ShopContext } from '../config/ShopContext.jsx';
import WishlistCard from '../Components/WishlistCard';
import { Link } from 'react-router-dom';
import { useProductsByIds } from '../Utility/useProducts';
import { PageLoader } from '../Components/Motion';

const Wishlist = () => {
    const { wishlist } = useContext(ShopContext);
    // Fetch only the wishlisted products, newest first
    const { products, loading: fetching } = useProductsByIds([...(wishlist || [])].reverse());
    const loading = fetching && !products.length;
    const wishlistItems = products;

    return (
        <div className="bg-(--color-green)/1 lg:pb-20 lg:pt-10 mt-20 lg:mt-20 pt-5 px-4 pb-20 md:px-10 lg:px-15">

           <h1 className="zy-rise text-2xl lg:text-4xl text-(--color-green) mb-8 other">My Wishlist</h1>

            {loading ? (
                /* --- INFINITY LOADER --- */
                <PageLoader label="Loading Favorites" />
            ) : wishlistItems.length > 0 ? (
                /* --- GRID VIEW --- */
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10">
                    {wishlistItems.map((item) => (
                        <WishlistCard key={item._id} product={item} />
                    ))}
                </div>
            ) : (
                /* --- EMPTY STATE --- */
                <div className="zy-rise text-center py-15 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200" style={{ '--d': '120ms' }}>
                    <div className="flex justify-center mb-4">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="64"
                            height="64"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            className="text-red-500"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1"
                                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-serif text-gray-500">Your wishlist is empty</h2>
                    <p className="text-gray-400 mt-2 mb-8">Save items you love to find them easily later.</p>
                    <Link
                        to="/"
                        className="inline-block bg-(--color-green) text-white px-10 py-3 rounded-full font-medium hover:bg-(--color-gold) transition-all transform hover:scale-105"
                    >
                        Explore Collection
                    </Link>
                </div>
            )}
        </div>
    );
};

export default Wishlist;