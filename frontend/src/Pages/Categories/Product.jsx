import React, { useContext, useEffect, useState, useRef } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ShopContext } from '../../config/ShopContext';
import Swal from 'sweetalert2';
import {
    ShieldCheck, Gem, Truck, Star, Heart, Share2, Maximize2,
    X, ChevronLeft, ChevronRight, Sparkles, ShoppingBag, Loader2
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { optimizeImage } from '../../Utility/image';
import { Reveal } from '../../Components/Motion';

export const Product = () => {
    const { productId } = useParams();
    const { currency, addToCart, user, addToWishlist, removeFromWishlist, wishlist, cartItems, backendUrl } = useContext(ShopContext);
    const [productData, setProductData] = useState(null);
    const [loadError, setLoadError] = useState(null); // null | 'notfound' | 'error'
    const [reviewData, setReviewData] = useState({ reviews: [], totalReviews: 0, avgRating: 0 });
    const [isAdding, setIsAdding] = useState(false);
    const [mainImage, setMainImage] = useState('');
    const [activeTab, setActiveTab] = useState('description');
    const [currentSlide, setCurrentSlide] = useState(0);
    const scrollRef = useRef(null);
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [viewerIndex, setViewerIndex] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();

    const isWishlistedId = (id) => wishlist?.includes(id);
    const handleWishlistClick = (_id) => {
        if (isWishlistedId(_id)) {
            removeFromWishlist(_id);
            toast.info("Removed from wishlist", { toastId: `wish-${_id}` });
        } else {
            addToWishlist(_id);
        }
    };

    // Integrated Share Logic
    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: productData.title,
                url: window.location.href,
            }).catch(() => { /* share sheet dismissed */ });
        } else {
            navigator.clipboard.writeText(window.location.href);
            Swal.fire({
                toast: true,
                position: 'bottom-end',
                icon: 'success',
                title: 'Link copied to clipboard',
                showConfirmButton: false,
                timer: 1500
            });
        }
    };

    const handleAddToCart = async (_id) => {
        if (isAdding) return;

        if (!user.isLoggedIn) {
            Swal.fire({
                title: 'Login Required',
                text: `Please "log in" to add items to your cart!`,
                icon: 'info',
                showCancelButton: true,
                confirmButtonColor: '#2e4a3e',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Go to Login',
                cancelButtonText: 'Maybe Later',
                scrollbarPadding: false
            }).then((result) => {
                if (result.isConfirmed) {
                    navigate("/login", {
                        state: { from: location, redirectTo: location.pathname + location.search }
                    });
                }
            });
            return;
        }

        const available = getTotalStock(productData);
        const inBag = cartItems?.[_id] || 0;
        if (available <= 0) return;
        if (inBag >= available) {
            toast.info(`Only ${available} left in stock, and they're already in your bag`, { toastId: `cart-max-${_id}` });
            return;
        }

        setIsAdding(true);
        const added = await addToCart(_id);
        setIsAdding(false);
        if (!added) return;

        Swal.fire({
            icon: 'success',
            title: 'Added to cart',
            toast: true,
            position: 'bottom-end',
            background: '#2e4a3e',
            color: '#ffffff',
            iconColor: '#ffffff',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true,
            didOpen: (toast) => {
                const progressBar = toast.querySelector('.swal2-timer-progress-bar');
                if (progressBar) {
                    progressBar.style.backgroundColor = '#c6a664';
                }
            }
        });

        navigate('/cart');
    }

    const downloadImage = async (url) => {
        const btn = document.getElementById('zyro-download-btn');

        btn.disabled = true;
        btn.innerHTML = '⏳ Fetching image...';
        btn.style.background = '#b0955e';
        btn.style.opacity = '0.8';
        btn.style.cursor = 'not-allowed';

        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error('Fetch failed');

            btn.innerHTML = '📦 Downloading...';

            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = 'zyro-jewellery.jpg';
            a.click();
            URL.revokeObjectURL(blobUrl);

            btn.innerHTML = '✅ Downloaded!';
            btn.style.background = 'var(--color-gold)';
            btn.style.opacity = '1';

        } catch {
            btn.innerHTML = '❌ Failed — Tap to retry';
            btn.style.background = '#b76e79';
            btn.style.opacity = '1';
            btn.style.cursor = 'pointer';
            btn.disabled = false;
            btn.onclick = () => downloadImage(url);
        }
    };

    const handleTryOnRedirect = async () => {
        const productImage = mainImage || productData?.images?.[0];

        if (!productImage) {
            Swal.fire({
                title: 'Oops!',
                text: 'Product image is not available. Please try again later.',
                icon: 'error',
                confirmButtonColor: '#2e4a3e',
            });
            return;
        }

        const prompt = `I am uploading two images:\n1. The jewellery product image\n2. My photo\n\nGenerate a realistic image of me wearing that exact jewellery. Keep the focus on my face and make sure the face consistency is maintained well. Do not change anything else about my appearance, outfit but you can change the suitable background if required. Generate the image in the aspect ration of 3:4`;

        try {
            await navigator.clipboard.writeText(prompt);

            Swal.fire({
                title: '✨ AI Try-On Ready!',
                html: `
                <p style="font-size: 0.9rem; color: #374151; line-height: 1.8;">
                    Your try-on prompt has been copied!<br/><br/>
                    <strong style="color: #2e4a3e;">Steps to follow:</strong><br/>
                    1️⃣ Download the jewellery image below<br/>
                    2️⃣ Click <strong style="color: #2e4a3e;">"Open AI Studio"</strong> &amp; paste the prompt
                        <kbd style="background:#e9e9e9; color:#2e4a3e; padding:1px 6px; border-radius:4px; font-size:0.8rem;">Ctrl+V</kbd><br/>
                    3️⃣ Upload the downloaded image + your photo together<br/>
                    4️⃣ Hit send &amp; see yourself in the jewellery! 💍
                </p>
                <button
                    id="zyro-download-btn"
                    style="margin-top:14px; padding: 11px 24px;
                    background: #c6a664; color: #2e4a3e; border-radius:10px; border: 2px solid #2e4a3e;
                    font-size:0.85rem; font-weight:700; cursor:pointer; width:100%;
                    letter-spacing: 0.05em; transition: all 0.3s ease;">
                    ⬇️ Download Jewellery Image
                </button>
            `,
                background: '#fff8f1',
                color: '#374151',
                iconColor: '#c6a664',
                confirmButtonColor: '#2e4a3e',
                confirmButtonText: '🚀 Open AI Studio',
                showCancelButton: true,
                cancelButtonText: 'Cancel',
                cancelButtonColor: 'var(--color-slateGray)',
                scrollbarPadding: false,
                didOpen: () => {
                    const btn = document.getElementById('zyro-download-btn');
                    if (btn) btn.addEventListener('click', () => downloadImage(productImage));
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    window.open("https://gemini.google.com", "_blank", "noopener,noreferrer");
                }
            });

        } catch {
            Swal.fire({
                title: 'Copy This Prompt',
                input: 'textarea',
                inputValue: prompt,
                inputAttributes: { rows: 6, readonly: true },
                text: 'Auto-copy failed. Please copy the prompt manually, then open AI Studio.',
                background: '#fff8f1',
                color: '#374151',
                confirmButtonColor: '#2e4a3e',
                confirmButtonText: '🚀 Open AI Studio',
            }).then((result) => {
                if (result.isConfirmed) {
                    if (result.isConfirmed) {
                        window.open("https://gemini.google.com", "_blank", "noopener,noreferrer");
                    }
                }
            });
        }
    };

    useEffect(() => {
        let cancelled = false;
        setProductData(null);
        setLoadError(null);
        setMainImage('');

        const fetchProductData = async () => {
            try {
                // Using the specific 'details' endpoint with the productId from useParams()
                const response = await axios.get(`${backendUrl}/api/products/details/${productId}`);
                if (cancelled) return;

                if (response.data.success && response.data.product) {
                    const product = response.data.product;
                    setProductData(product);
                    setMainImage(product.images?.[0] || product.thumbnail || '');
                } else {
                    setLoadError('notfound');
                }
            } catch (error) {
                if (cancelled) return;
                const status = error.response?.status;
                setLoadError(status === 404 || status === 400 ? 'notfound' : 'error');
                if (status !== 404) console.error("Error fetching product details:", error);
            }
        };

        if (productId) {
            fetchProductData();
        } else {
            setLoadError('notfound');
        }
        return () => { cancelled = true; };
    }, [productId, backendUrl]);

    // Real ratings for this product (reviews are keyed by the product's _id, not the slug)
    const productObjectId = productData?._id;
    useEffect(() => {
        if (!productObjectId) return;
        let cancelled = false;
        setReviewData({ reviews: [], totalReviews: 0, avgRating: 0 });
        axios.get(`${backendUrl}/api/review/product/${productObjectId}`)
            .then(({ data }) => {
                if (cancelled || !data?.success) return;
                setReviewData({
                    reviews: data.reviews || [],
                    totalReviews: data.totalReviews || 0,
                    avgRating: Number(data.avgRating) || 0,
                });
            })
            .catch((error) => console.error("Error fetching reviews:", error));
        return () => { cancelled = true; };
    }, [productObjectId, backendUrl]);

    // Lock page scroll while the full-screen viewer is open, and always restore it
    useEffect(() => {
        if (!isViewerOpen) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previous; };
    }, [isViewerOpen]);

    const handleScroll = () => {
        if (scrollRef.current) {
            const width = scrollRef.current.offsetWidth;
            const index = Math.round(scrollRef.current.scrollLeft / width);
            setCurrentSlide(index);
        }
    };

    const openViewer = (index) => {
        setViewerIndex(index < 0 ? 0 : index);
        setIsViewerOpen(true);
    };

    // ---------------------------------------------------------------------
    // Presentation-only state (gallery zoom, sticky bar, micro-interactions)
    // ---------------------------------------------------------------------
    const galleryImages = productData
        ? (productData.images?.length ? productData.images : [productData.thumbnail].filter(Boolean))
        : [];
    const galleryCount = galleryImages.length;
    const zoomRef = useRef(null);
    const ctaRef = useRef(null);
    const touchStartX = useRef(null);
    const [isCtaVisible, setIsCtaVisible] = useState(true);
    const [heartPulse, setHeartPulse] = useState(0);

    // Reveal the compact mobile bag bar only while the main CTA is off screen
    useEffect(() => {
        const node = ctaRef.current;
        if (!node || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            ([entry]) => setIsCtaVisible(entry.isIntersecting),
            { rootMargin: '0px 0px -24px 0px' }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [productObjectId]);

    // Keyboard navigation for the full-screen viewer
    useEffect(() => {
        if (!isViewerOpen || galleryCount === 0) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setIsViewerOpen(false);
            else if (e.key === 'ArrowRight') setViewerIndex((p) => (p + 1) % galleryCount);
            else if (e.key === 'ArrowLeft') setViewerIndex((p) => (p - 1 + galleryCount) % galleryCount);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isViewerOpen, galleryCount]);

    const handleZoomMove = (e) => {
        const node = zoomRef.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        node.style.setProperty('--zx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
        node.style.setProperty('--zy', `${((e.clientY - rect.top) / rect.height) * 100}%`);
    };

    const scrollToSlide = (idx) => {
        const node = scrollRef.current;
        if (!node) return;
        node.scrollTo({ left: idx * node.offsetWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    };

    const toggleWishlist = () => {
        if (!isWishlistedId(productData._id)) setHeartPulse((n) => n + 1);
        handleWishlistClick(productData._id);
    };

    const stepViewer = (dir) => setViewerIndex((p) => (p + dir + galleryCount) % galleryCount);

    if (loadError) {
        return (
            <div className="zy-motion mt-20 px-4 py-24 flex flex-col items-center justify-center text-center min-h-[60vh]">
                <style>{PRODUCT_STYLES}</style>
                <span className="zy-rise w-16 h-16 rounded-full border border-(--color-gold)/40 flex items-center justify-center mb-6">
                    <Gem size={26} strokeWidth={1.25} className="text-(--color-gold)" aria-hidden="true" />
                </span>
                <h1 className="zy-rise font-cg text-3xl sm:text-4xl text-(--color-green) mb-3" style={{ '--d': '80ms' }}>
                    {loadError === 'notfound' ? 'Product not found' : "We couldn't load this product"}
                </h1>
                <p className="zy-rise para text-gray-500 mb-10 max-w-md" style={{ '--d': '160ms' }}>
                    {loadError === 'notfound'
                        ? 'This piece may have sold out or is no longer available.'
                        : 'Please check your connection and try again.'}
                </p>
                <Link
                    to="/new-arrivals"
                    className="zy-rise zy-press title px-9 py-3.5 bg-(--color-green) text-white rounded-full text-[11px] tracking-[0.25em] uppercase hover:bg-(--color-gold) hover:text-(--color-green) transition-colors duration-500"
                    style={{ '--d': '240ms' }}
                >
                    Explore New Arrivals
                </Link>
            </div>
        );
    }

    if (!productData) return (
        <div className="zy-motion bg-white min-h-screen pt-20" role="status" aria-live="polite">
            <style>{PRODUCT_STYLES}</style>
            <span className="sr-only">Loading product details…</span>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-20">
                <div className="zy-skel h-3 w-48 rounded-full mb-8" />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 xl:gap-20">
                    <div className="lg:col-span-7 flex gap-4">
                        <div className="hidden md:flex flex-col gap-3 w-16 lg:w-20 shrink-0">
                            {[0, 1, 2].map((n) => <div key={n} className="zy-skel aspect-square rounded-md" />)}
                        </div>
                        <div className="zy-skel flex-1 aspect-square rounded-md" />
                    </div>
                    <div className="lg:col-span-5 space-y-5 pt-2">
                        <div className="zy-skel h-3 w-32 rounded-full" />
                        <div className="zy-skel h-10 w-4/5 rounded-md" />
                        <div className="zy-skel h-4 w-40 rounded-full" />
                        <div className="zy-skel h-10 w-36 rounded-md mt-8" />
                        <div className="grid grid-cols-2 gap-4 pt-4">
                            <div className="zy-skel h-10 rounded-md" />
                            <div className="zy-skel h-10 rounded-md" />
                        </div>
                        <div className="zy-skel h-14 w-full rounded-full mt-6" />
                        <div className="zy-skel h-12 w-full rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );

    const discountPercentage = productData.comparePrice > productData.price
        ? Math.round(((productData.comparePrice - productData.price) / productData.comparePrice) * 100)
        : 0;

    const images = galleryImages;
    const totalStock = getTotalStock(productData);
    const isSoldOut = totalStock <= 0;
    const inBag = cartItems?.[productData._id] || 0;
    const isBagFull = !isSoldOut && inBag >= totalStock;
    const isWishlisted = isWishlistedId(productData._id);
    const { avgRating, totalReviews, reviews } = reviewData;
    const roundedRating = Math.round(avgRating);

    const activeIndex = Math.max(0, images.indexOf(mainImage));
    const goToImage = (idx) => setMainImage(images[(idx + images.length) % images.length]);
    const hasCompare = productData.comparePrice > productData.price;
    const cartDisabled = isSoldOut || isBagFull || isAdding;
    const cartLabel = isSoldOut ? "Sold Out" : isBagFull ? "Max quantity in bag" : isAdding ? "Adding..." : "Add to Bag";
    const cartLabelShort = isSoldOut ? "Sold Out" : isBagFull ? "Max in bag" : isAdding ? "Adding…" : "Add to Bag";
    const categoryLabel = productData.category ? String(productData.category) : '';
    const categoryPath = CATEGORY_ROUTES[categoryLabel.toLowerCase().trim()];
    const finishes = [...new Set((productData.variants || []).map((v) => v.color).filter(Boolean))];
    const showStickyBar = !isCtaVisible && !isViewerOpen;

    return (
        <div className="zy-motion bg-white min-h-screen pt-20 pb-28 lg:pb-0">
            <style>{PRODUCT_STYLES}</style>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 sm:pt-8">

                {/* --- Breadcrumb --- */}
                <nav aria-label="Breadcrumb" className="zy-rise title text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-gray-400">
                    <ol className="flex items-center gap-2 min-w-0">
                        <li><Link to="/" className="zy-link hover:text-(--color-green) transition-colors">Home</Link></li>
                        {categoryLabel && (
                            <>
                                <li aria-hidden="true" className="text-(--color-gold)">/</li>
                                <li>
                                    {categoryPath
                                        ? <Link to={`/category/${categoryPath}`} className="zy-link hover:text-(--color-green) transition-colors">{categoryLabel}</Link>
                                        : categoryLabel}
                                </li>
                            </>
                        )}
                        <li aria-hidden="true" className="text-(--color-gold)">/</li>
                        <li className="truncate text-gray-600" aria-current="page">{productData.title}</li>
                    </ol>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 xl:gap-20 mt-5 lg:mt-8">

                    {/* --- LEFT: Image Gallery --- */}
                    <div className="lg:col-span-7 min-w-0">

                        {/* Mobile: swipe carousel */}
                        <div className="md:hidden zy-rise" style={{ '--d': '60ms' }}>
                            <div className="relative -mx-4 sm:-mx-6">
                                <div ref={scrollRef} onScroll={handleScroll} className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar bg-(--color-lightPink)">
                                    {images.map((img, idx) => (
                                        <button
                                            type="button"
                                            key={idx}
                                            className="min-w-full snap-center aspect-square cursor-zoom-in"
                                            onClick={() => openViewer(idx)}
                                            aria-label={`View image ${idx + 1} of ${images.length} full screen`}
                                        >
                                            <img
                                                src={optimizeImage(img, 1000)}
                                                alt={`${productData.title} - image ${idx + 1} of ${images.length}`}
                                                loading={idx === 0 ? 'eager' : 'lazy'}
                                                decoding="async"
                                                className="w-full h-full object-cover"
                                            />
                                        </button>
                                    ))}
                                </div>
                                <div className="absolute top-4 right-4 flex flex-col gap-2.5">
                                    <GlassButton
                                        onClick={toggleWishlist}
                                        label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                                        pressed={isWishlisted}
                                    >
                                        <Heart key={heartPulse} size={18} strokeWidth={1.5} fill={isWishlisted ? "currentColor" : "none"} className={`${isWishlisted ? 'text-(--color-rosegold)' : ''} ${heartPulse ? 'zy-heart-pop' : ''}`} />
                                    </GlassButton>
                                    <GlassButton onClick={handleShare} label="Share this product">
                                        <Share2 size={17} strokeWidth={1.5} />
                                    </GlassButton>
                                </div>
                                {images.length > 1 && (
                                    <span className="absolute bottom-4 right-4 title text-[10px] tracking-[0.2em] px-3 py-1.5 rounded-full bg-white/80 backdrop-blur text-(--color-green)">
                                        {currentSlide + 1} / {images.length}
                                    </span>
                                )}
                            </div>
                            {images.length > 1 && (
                                <div className="flex justify-center gap-2 mt-4">
                                    {images.map((_, idx) => (
                                        <button
                                            type="button"
                                            key={idx}
                                            onClick={() => scrollToSlide(idx)}
                                            aria-label={`Go to image ${idx + 1}`}
                                            aria-current={currentSlide === idx}
                                            className="py-2 cursor-pointer"
                                        >
                                            <span className={`block h-0.5 rounded-full transition-all duration-500 ${currentSlide === idx ? 'w-10 bg-(--color-green)' : 'w-5 bg-(--color-green)/20'}`} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Tablet & desktop: thumbnails + zoomable stage */}
                        <div className="hidden md:flex gap-4 lg:gap-5">
                            {images.length > 1 && (
                                <div className="zy-rise flex flex-col gap-3 w-16 lg:w-20 shrink-0" style={{ '--d': '140ms' }}>
                                    {images.map((img, idx) => (
                                        <button
                                            type="button"
                                            key={idx}
                                            onClick={() => setMainImage(img)}
                                            aria-label={`Show image ${idx + 1}`}
                                            aria-current={activeIndex === idx}
                                            className={`group/thumb relative aspect-square rounded-md overflow-hidden cursor-pointer bg-(--color-lightPink) transition-all duration-500 ${activeIndex === idx
                                                ? 'ring-1 ring-(--color-green) ring-offset-2 opacity-100'
                                                : 'opacity-55 hover:opacity-100'
                                                }`}
                                        >
                                            <img
                                                src={optimizeImage(img, 200)}
                                                alt={`${productData.title} - thumbnail ${idx + 1}`}
                                                loading="lazy"
                                                decoding="async"
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover/thumb:scale-105"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div
                                ref={zoomRef}
                                onMouseMove={handleZoomMove}
                                className="zy-rise zy-zoom group relative flex-1 aspect-square overflow-hidden rounded-md bg-(--color-lightPink)"
                                style={{ '--d': '60ms' }}
                            >
                                <button
                                    type="button"
                                    onClick={() => openViewer(activeIndex)}
                                    aria-label="View full screen"
                                    className="absolute inset-0 cursor-zoom-in"
                                >
                                    {images.map((img, idx) => (
                                        <img
                                            key={idx}
                                            src={optimizeImage(img, 1000)}
                                            alt={idx === activeIndex ? `${productData.title} - main image` : ''}
                                            aria-hidden={idx !== activeIndex}
                                            loading={idx === 0 ? 'eager' : 'lazy'}
                                            decoding="async"
                                            className={`zy-zoom-img absolute inset-0 w-full h-full object-cover ${idx === activeIndex ? 'opacity-100 is-active' : 'opacity-0'}`}
                                        />
                                    ))}
                                </button>

                                <div className="absolute top-5 right-5 flex flex-col gap-2.5 z-10">
                                    <GlassButton
                                        onClick={toggleWishlist}
                                        label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                                        pressed={isWishlisted}
                                    >
                                        <Heart key={heartPulse} size={18} strokeWidth={1.5} fill={isWishlisted ? "currentColor" : "none"} className={`${isWishlisted ? 'text-(--color-rosegold)' : ''} ${heartPulse ? 'zy-heart-pop' : ''}`} />
                                    </GlassButton>
                                    <GlassButton onClick={handleShare} label="Share this product">
                                        <Share2 size={17} strokeWidth={1.5} />
                                    </GlassButton>
                                    <GlassButton onClick={() => openViewer(activeIndex)} label="View full screen">
                                        <Maximize2 size={16} strokeWidth={1.5} />
                                    </GlassButton>
                                </div>

                                {images.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => goToImage(activeIndex - 1)}
                                            aria-label="Previous image"
                                            className="zy-press absolute left-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/85 backdrop-blur text-(--color-green) flex items-center justify-center shadow-sm cursor-pointer opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 focus-visible:opacity-100 transition-all duration-500 hover:bg-(--color-green) hover:text-white"
                                        >
                                            <ChevronLeft size={20} strokeWidth={1.5} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => goToImage(activeIndex + 1)}
                                            aria-label="Next image"
                                            className="zy-press absolute right-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/85 backdrop-blur text-(--color-green) flex items-center justify-center shadow-sm cursor-pointer opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 focus-visible:opacity-100 transition-all duration-500 hover:bg-(--color-green) hover:text-white"
                                        >
                                            <ChevronRight size={20} strokeWidth={1.5} />
                                        </button>
                                        <span className="absolute bottom-5 left-5 z-10 title text-[10px] tracking-[0.3em] text-(--color-green) px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur pointer-events-none">
                                            {String(activeIndex + 1).padStart(2, '0')}
                                            <span className="inline-block w-8 h-px bg-(--color-green)/40 align-middle mx-2" />
                                            {String(images.length).padStart(2, '0')}
                                        </span>
                                    </>
                                )}
                                <span className="hidden xl:block absolute bottom-5 right-5 z-10 title text-[9px] tracking-[0.3em] uppercase text-(--color-green) px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700">
                                    Hover to zoom · Click to expand
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* --- RIGHT: Information Section --- */}
                    <div className="lg:col-span-5 lg:sticky lg:top-28 self-start">
                        {categoryLabel && (
                            <p className="zy-rise title text-[10px] sm:text-[11px] tracking-[0.35em] uppercase text-(--color-darkgold)" style={{ '--d': '120ms' }}>
                                {categoryLabel}
                            </p>
                        )}

                        <h1 className="zy-rise font-cg text-[2rem] sm:text-[2.5rem] xl:text-[2.85rem] leading-[1.08] text-(--color-green) mt-3" style={{ '--d': '180ms' }}>
                            {productData.title}
                        </h1>

                        <div className="zy-rise mt-4" style={{ '--d': '240ms' }}>
                            {totalReviews > 0 ? (
                                <a href="#reviews" className="group inline-flex items-center gap-3">
                                    <StarRow rating={roundedRating} size={14} />
                                    <span className="title text-[11px] tracking-[0.12em] text-gray-500 group-hover:text-(--color-green) transition-colors">
                                        {avgRating.toFixed(1)} · {totalReviews} {totalReviews === 1 ? 'Review' : 'Reviews'}
                                    </span>
                                </a>
                            ) : (
                                <p className="title text-[11px] tracking-[0.12em] text-gray-400">No reviews yet</p>
                            )}
                        </div>

                        <div className="zy-rise mt-7 pt-7 border-t border-(--color-green)/10 flex items-baseline flex-wrap gap-x-4 gap-y-2" style={{ '--d': '300ms' }}>
                            <span className="font-cg text-[2.4rem] sm:text-[2.75rem] leading-none text-(--color-green)">
                                {currency}{formatPrice(productData.price)}
                            </span>
                            {hasCompare && (
                                <>
                                    <span className="title text-sm text-gray-400 line-through decoration-gray-300">{currency} {formatPrice(productData.comparePrice)}</span>
                                    <span className="title self-center text-[10px] font-semibold tracking-[0.2em] uppercase px-3 py-1 rounded-full bg-(--color-gold)/15 text-(--color-darkgold) border border-(--color-gold)/40">
                                        {discountPercentage}% OFF
                                    </span>
                                </>
                            )}
                        </div>

                        <dl className="zy-rise grid grid-cols-2 gap-x-6 gap-y-5 mt-8" style={{ '--d': '360ms' }}>
                            <Spec icon={<Gem size={15} strokeWidth={1.5} />} label="Material" value={productData.material} />
                            <Spec icon={<ShieldCheck size={15} strokeWidth={1.5} />} label="Quality" value="Anti-Tarnish" />
                            {finishes.length > 0 && <Spec icon={<Sparkles size={15} strokeWidth={1.5} />} label="Colour" value={finishes.join(', ')} />}
                            {productData.plating && productData.plating !== productData.material && <Spec icon={<Sparkles size={15} strokeWidth={1.5} />} label="Plating" value={productData.plating} />}
                        </dl>

                        <div className="zy-rise" style={{ '--d': '420ms' }}>
                            <StockMeter count={totalStock} />
                        </div>

                        {/* Integrated Actions Section */}
                        <div className="zy-rise mt-7" style={{ '--d': '480ms' }}>
                            <div ref={ctaRef} className="flex gap-3">
                                <button
                                    onClick={() => handleAddToCart(productData._id)}
                                    disabled={cartDisabled}
                                    className={`zy-press relative overflow-hidden flex-1 h-14 rounded-full title text-[11px] sm:text-xs font-semibold tracking-[0.25em] uppercase flex items-center justify-center gap-3 transition-all duration-500 ${cartDisabled
                                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                        : "zy-btn-shine bg-(--color-green) text-white cursor-pointer hover:shadow-[0_18px_40px_-18px_rgba(46,74,62,0.85)] hover:-translate-y-0.5"
                                        }`}
                                >
                                    {isAdding
                                        ? <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                                        : !isSoldOut && !isBagFull && <ShoppingBag size={17} strokeWidth={1.5} aria-hidden="true" />}
                                    {cartLabel}
                                </button>
                                <button
                                    onClick={toggleWishlist}
                                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                                    aria-pressed={isWishlisted}
                                    className={`zy-press relative shrink-0 w-14 h-14 rounded-full border flex items-center justify-center cursor-pointer transition-all duration-500 ${isWishlisted
                                        ? 'border-(--color-rosegold)/40 bg-(--color-rosegold)/10 text-(--color-rosegold)'
                                        : 'border-(--color-green)/25 text-(--color-green) hover:border-(--color-green) hover:bg-(--color-green)/5'
                                        }`}
                                >
                                    {heartPulse > 0 && isWishlisted && <span key={`ring-${heartPulse}`} className="zy-ring absolute inset-0 rounded-full border border-(--color-rosegold)" aria-hidden="true" />}
                                    <Heart key={heartPulse} size={19} strokeWidth={1.5} fill={isWishlisted ? "currentColor" : "none"} className={heartPulse ? 'zy-heart-pop' : ''} />
                                </button>
                            </div>
                            {inBag > 0 && !isSoldOut && (
                                <p className="para text-xs text-gray-500 mt-3 text-center">
                                    {inBag} already in your bag{isBagFull ? ' — that’s all we have left.' : '.'}
                                </p>
                            )}

                            <button
                                onClick={handleTryOnRedirect}
                                className="zy-press group w-full mt-3 h-13 rounded-full border border-(--color-gold) text-(--color-green) title text-[11px] font-semibold tracking-[0.22em] uppercase flex items-center justify-center gap-3 cursor-pointer transition-all duration-500 hover:bg-(--color-green) hover:border-(--color-green) hover:text-(--color-gold)"
                            >
                                <Sparkles size={16} strokeWidth={1.5} className="transition-transform duration-700 group-hover:rotate-12 group-hover:scale-110" />
                                Try On with Gemini AI
                            </button>

                            <div className="flex items-center justify-center gap-8 mt-5">
                                <button onClick={handleShare} className="zy-link title inline-flex items-center gap-2 text-[10px] tracking-[0.25em] uppercase text-gray-500 hover:text-(--color-green) transition-colors cursor-pointer">
                                    <Share2 size={14} strokeWidth={1.5} /> Share
                                </button>
                                <a href="#reviews" className="zy-link title inline-flex items-center gap-2 text-[10px] tracking-[0.25em] uppercase text-gray-500 hover:text-(--color-green) transition-colors">
                                    <Star size={14} strokeWidth={1.5} /> Reviews
                                </a>
                            </div>
                        </div>

                        <div className="zy-rise mt-8 pt-7 border-t border-(--color-green)/10 grid grid-cols-2 gap-5" style={{ '--d': '540ms' }}>
                            <DeliveryItem icon={<Truck size={17} strokeWidth={1.5} />} title="Fast Delivery" desc="Ships within 48 hours." />
                            <DeliveryItem icon={<ShieldCheck size={17} strokeWidth={1.5} />} title="Warranty" desc="Lifetime Plating Warranty." />
                        </div>
                    </div>
                </div>

                {/* --- Tabs Section --- */}
                <Reveal as="section" className="mt-20 lg:mt-28" aria-label="Product information">
                    <div className="flex justify-start sm:justify-center gap-7 sm:gap-12 border-b border-(--color-green)/10 overflow-x-auto no-scrollbar" role="tablist">
                        {['description', 'care & maintenance', 'shipping & return'].map((tab) => (
                            <button
                                key={tab}
                                role="tab"
                                aria-selected={activeTab === tab}
                                onClick={() => setActiveTab(tab)}
                                className={`relative shrink-0 pb-4 title text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.25em] cursor-pointer transition-colors duration-500 ${activeTab === tab ? 'text-(--color-green)' : 'text-gray-400 hover:text-gray-600'}`}
                            >
                                {tab}
                                <span className={`absolute -bottom-px left-0 w-full h-px bg-(--color-green) origin-left transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${activeTab === tab ? 'scale-x-100' : 'scale-x-0'}`} />
                            </button>
                        ))}
                    </div>
                    <div key={activeTab} role="tabpanel" className="zy-fade max-w-3xl mx-auto pt-10 min-h-44 para text-gray-600 text-[15px] leading-[1.9]">
                        {activeTab === 'description' && <p className="whitespace-pre-line">{productData.description}</p>}
                        {activeTab === 'care & maintenance' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h4 className="title text-[11px] font-semibold uppercase tracking-[0.25em] text-(--color-green)">Handling Tips</h4>
                                    <ul className="space-y-3 text-sm text-gray-600 leading-relaxed">
                                        {[
                                            'Store in original packaging or a soft pouch to avoid scratches.',
                                            'Avoid contact with water, perfume, hairspray, and lotions.',
                                            'Remove before swimming, washing hands, or intense exercise.',
                                            'Avoid hard contact against objects that can chip gemstones.',
                                        ].map((tip) => (
                                            <li key={tip} className="flex gap-3">
                                                <span className="text-(--color-gold) text-[8px] mt-2" aria-hidden="true">◆</span>
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="bg-(--color-lightPink) p-7 rounded-md border border-(--color-gold)/20">
                                    <h4 className="title text-[11px] font-semibold uppercase tracking-[0.25em] text-(--color-green) mb-3">Our Promise</h4>
                                    <p className="text-sm text-gray-600 leading-relaxed">
                                        ZYRO jewellery is crafted for occasional elegance. Should your plating fade over time,
                                        we offer <span className="font-semibold text-(--color-green)">complimentary re-plating</span>.
                                    </p>
                                    <div className="mt-5 pt-5 border-t border-(--color-gold)/25">
                                        <p className="title text-[10px] text-gray-400 uppercase tracking-[0.2em]">Warranty Note</p>
                                        <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                                            Free re-plating within warranty. Shipping to ZYRO office is covered by the customer,
                                            return shipping is on us.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                        {activeTab === 'shipping & return' && (
                            <p>
                                ZYRO’s top priority is to ensure customer satisfaction.
                                You may request a return within 48 hours of receiving your order.
                                An unboxing video is mandatory for return claims (for full guidelines, please refer to our Return Policy)
                                and must clearly show the sealed package, the complete unboxing process, and the issue. Product(s) can
                                be returned within 48 hours only if the jewellery piece is clearly shown as missing or defective in the unboxing video.
                                Product(s) cannot be returned under any other circumstances. Please note that refunds are not provided; eligible orders
                                will receive a replacement product.
                            </p>
                        )}
                    </div>
                </Reveal>

                {/* --- Customer Reviews --- */}
                <Reveal as="section" id="reviews" className="mt-20 lg:mt-28 pt-14 border-t border-(--color-green)/10 scroll-mt-28 pb-16 lg:pb-24">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
                        <div className="lg:col-span-4">
                            <p className="title text-[10px] tracking-[0.35em] uppercase text-(--color-darkgold)">Testimonials</p>
                            <h2 className="font-cg text-3xl sm:text-4xl text-(--color-green) mt-3">
                                Customer Reviews {totalReviews > 0 && <span className="text-gray-400 text-2xl">({totalReviews})</span>}
                            </h2>
                            {totalReviews > 0 && (
                                <div className="mt-6 flex items-center gap-5">
                                    <span className="font-cg text-6xl leading-none text-(--color-green)">{avgRating.toFixed(1)}</span>
                                    <div>
                                        <StarRow rating={roundedRating} size={15} />
                                        <p className="title text-[10px] tracking-[0.2em] uppercase text-gray-400 mt-2">
                                            Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="lg:col-span-8">
                            {totalReviews === 0 ? (
                                <div className="rounded-md border border-dashed border-(--color-gold)/40 bg-(--color-lightPink)/60 px-6 py-10 text-center">
                                    <Star size={20} strokeWidth={1.25} className="mx-auto text-(--color-gold) mb-3" aria-hidden="true" />
                                    <p className="para text-sm text-gray-500">No reviews yet. Reviews come from verified buyers after delivery.</p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-(--color-green)/10">
                                    {reviews.slice(0, 10).map((r, idx) => {
                                        const name = [r.userId?.firstName, r.userId?.lastName?.[0] ? `${r.userId.lastName[0]}.` : '']
                                            .filter(Boolean).join(' ') || 'Verified Buyer';
                                        return (
                                            <Reveal as="li" key={r._id} delay={Math.min(idx, 5) * 80} className="py-7 first:pt-0">
                                                <div className="flex items-start gap-4">
                                                    <span className="shrink-0 w-10 h-10 rounded-full bg-(--color-gold)/15 text-(--color-darkgold) font-cg text-lg flex items-center justify-center" aria-hidden="true">
                                                        {name.charAt(0).toUpperCase()}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                                            <div className="flex items-center gap-3">
                                                                <span className="para text-sm font-semibold text-gray-800">{name}</span>
                                                                {r.verified && <span className="title text-[9px] font-semibold uppercase tracking-[0.2em] text-(--color-green) bg-(--color-green)/8 px-2 py-0.5 rounded-full">Verified</span>}
                                                            </div>
                                                            {r.createdAt && <span className="title text-[10px] tracking-[0.1em] text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span>}
                                                        </div>
                                                        <div className="mt-1.5"><StarRow rating={r.rating} size={12} /></div>
                                                        <p className="para text-sm text-gray-600 leading-relaxed mt-3">{r.review}</p>
                                                        {r.image && (
                                                            <img
                                                                src={optimizeImage(r.image, 200)}
                                                                alt={`Photo from ${name}'s review`}
                                                                loading="lazy"
                                                                decoding="async"
                                                                className="mt-4 w-20 h-20 object-cover rounded-md border border-(--color-green)/10"
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            </Reveal>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </div>
                </Reveal>
            </div>

            {/* --- MOBILE STICKY ADD-TO-BAG BAR (leaves room for the chat bubble) --- */}
            <div
                aria-hidden={!showStickyBar}
                className={`lg:hidden fixed left-3 right-24 bottom-5 z-40 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${showStickyBar ? 'translate-y-0 opacity-100' : 'translate-y-[140%] opacity-0 pointer-events-none'}`}
            >
                <div className="flex items-center gap-3 h-16 pl-2 pr-2 rounded-full bg-white/90 backdrop-blur-md border border-(--color-green)/10 shadow-[0_18px_40px_-18px_rgba(46,74,62,0.55)]">
                    <img
                        src={optimizeImage(images[0], 120)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="hidden min-[400px]:block w-12 h-12 rounded-full object-cover bg-(--color-lightPink)"
                    />
                    <div className="min-w-0 flex-1 pl-2 min-[400px]:pl-0 leading-tight">
                        <p className="font-cg text-xl text-(--color-green) whitespace-nowrap">{currency}{formatPrice(productData.price)}</p>
                        {hasCompare && <p className="title text-[10px] text-gray-400 line-through whitespace-nowrap">{currency} {formatPrice(productData.comparePrice)}</p>}
                    </div>
                    <button
                        tabIndex={showStickyBar ? 0 : -1}
                        onClick={() => handleAddToCart(productData._id)}
                        disabled={cartDisabled}
                        className={`zy-press shrink-0 h-12 px-5 rounded-full title text-[10px] font-semibold tracking-[0.2em] uppercase flex items-center gap-2 transition-colors duration-500 ${cartDisabled ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-(--color-green) text-white cursor-pointer'}`}
                    >
                        {isAdding ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : !isSoldOut && !isBagFull && <ShoppingBag size={14} strokeWidth={1.5} aria-hidden="true" />}
                        {cartLabelShort}
                    </button>
                </div>
            </div>

            {/* --- FULLSCREEN IMAGE VIEWER --- */}
            {isViewerOpen && (
                <div
                    className="zy-motion zy-fade fixed inset-0 z-120 bg-(--color-lightPink) flex flex-col"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${productData.title} image viewer`}
                >
                    <div className="flex items-center justify-between px-5 sm:px-8 h-20 shrink-0">
                        <span className="title text-[11px] tracking-[0.3em] text-(--color-green)">
                            {String(viewerIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
                        </span>
                        <p className="hidden sm:block font-cg text-xl text-(--color-green) truncate px-6">{productData.title}</p>
                        <button onClick={() => setIsViewerOpen(false)} aria-label="Close viewer" className="zy-press cursor-pointer w-12 h-12 rounded-full border border-(--color-green)/20 text-(--color-green) flex items-center justify-center hover:bg-(--color-green) hover:text-white transition-colors duration-300">
                            <X size={20} strokeWidth={1.5} />
                        </button>
                    </div>

                    <div
                        className="relative flex-1 min-h-0 flex items-center justify-center px-4 sm:px-24"
                        onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
                        onTouchEnd={(e) => {
                            if (touchStartX.current == null) return;
                            const dx = e.changedTouches[0].clientX - touchStartX.current;
                            touchStartX.current = null;
                            if (Math.abs(dx) > 50 && images.length > 1) stepViewer(dx < 0 ? 1 : -1);
                        }}
                    >
                        <img
                            key={viewerIndex}
                            src={images[viewerIndex]}
                            alt={`${productData.title} - image ${viewerIndex + 1} of ${images.length}`}
                            className="zy-viewer-img max-w-full max-h-full object-contain select-none rounded-sm"
                        />
                        {images.length > 1 && (
                            <>
                                <button onClick={() => stepViewer(-1)} aria-label="Previous image" className="zy-press hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 cursor-pointer w-14 h-14 bg-(--color-green) rounded-full items-center justify-center text-white hover:bg-(--color-gold) hover:text-(--color-green) transition-colors duration-300"><ChevronLeft size={22} strokeWidth={1.5} /></button>
                                <button onClick={() => stepViewer(1)} aria-label="Next image" className="zy-press hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 cursor-pointer w-14 h-14 bg-(--color-green) rounded-full items-center justify-center text-white hover:bg-(--color-gold) hover:text-(--color-green) transition-colors duration-300"><ChevronRight size={22} strokeWidth={1.5} /></button>
                            </>
                        )}
                    </div>

                    <div className="shrink-0 flex items-center justify-center gap-3 py-6 px-4">
                        {images.length > 1 && (
                            <button onClick={() => stepViewer(-1)} aria-label="Previous image" className="zy-press sm:hidden cursor-pointer w-11 h-11 bg-(--color-green) rounded-full flex items-center justify-center text-white"><ChevronLeft size={20} strokeWidth={1.5} /></button>
                        )}
                        {images.map((img, idx) => (
                            <button
                                key={idx}
                                onClick={() => setViewerIndex(idx)}
                                aria-label={`Show image ${idx + 1}`}
                                aria-current={viewerIndex === idx}
                                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-md overflow-hidden cursor-pointer transition-all duration-500 ${viewerIndex === idx ? 'ring-1 ring-(--color-green) ring-offset-2 ring-offset-(--color-lightPink) opacity-100' : 'opacity-45 hover:opacity-100'}`}
                            >
                                <img src={optimizeImage(img, 200)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                            </button>
                        ))}
                        {images.length > 1 && (
                            <button onClick={() => stepViewer(1)} aria-label="Next image" className="zy-press sm:hidden cursor-pointer w-11 h-11 bg-(--color-green) rounded-full flex items-center justify-center text-white"><ChevronRight size={20} strokeWidth={1.5} /></button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const getTotalStock = (product) =>
    product?.variants?.reduce((acc, variant) => acc + (Number(variant.stock) || 0), 0) ?? 0;

const formatPrice = (value) => Number(value || 0).toLocaleString('en-IN');

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Product categories are stored singular ("Ring"); category pages are plural
const CATEGORY_ROUTES = {
    earring: 'earrings', earrings: 'earrings',
    necklace: 'necklaces', necklaces: 'necklaces',
    bracelet: 'bracelets', bracelets: 'bracelets',
    ring: 'rings', rings: 'rings',
};

const EASE = 'cubic-bezier(.22,1,.36,1)';
const PRODUCT_STYLES = `
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

    @keyframes zy-viewer-in { from { opacity: 0; transform: scale(.965); } to { opacity: 1; transform: none; } }
    @keyframes zy-heart { 0% { transform: scale(1); } 30% { transform: scale(1.35); } 60% { transform: scale(.9); } 100% { transform: scale(1); } }
    @keyframes zy-ring { from { transform: scale(.6); opacity: .8; } to { transform: scale(1.6); opacity: 0; } }
    @keyframes zy-shine { from { transform: translateX(-160%) skewX(-20deg); } to { transform: translateX(360%) skewX(-20deg); } }
    @keyframes zy-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes zy-skel { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }

    .zy-viewer-img { animation: zy-viewer-in .6s ${EASE} both; }
    .zy-heart-pop { animation: zy-heart .55s ${EASE}; }
    .zy-ring { animation: zy-ring .7s ${EASE} forwards; pointer-events: none; }

    .zy-press { transition-property: transform, translate, scale, background-color, color, border-color, box-shadow, opacity; }
    .zy-press:active:not(:disabled) { transform: scale(.96) !important; }

    .zy-btn-shine::after {
        content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 35%;
        background: linear-gradient(90deg, transparent, rgba(198,166,100,.45), transparent);
        transform: translateX(-160%) skewX(-20deg); pointer-events: none;
    }
    .zy-btn-shine:hover::after { animation: zy-shine 1.1s ${EASE}; }

    .zy-link { background-image: linear-gradient(currentColor, currentColor); background-size: 0 1px; background-repeat: no-repeat; background-position: 0 100%; transition: background-size .5s ${EASE}, color .3s ease; }
    .zy-link:hover { background-size: 100% 1px; }

    .zy-zoom-img { transform-origin: var(--zx, 50%) var(--zy, 50%); transition: opacity .8s ease, transform .7s ${EASE}; will-change: opacity, transform; }
    @media (hover: hover) and (pointer: fine) {
        .zy-zoom:hover .zy-zoom-img.is-active { transform: scale(1.9); }
    }

    .zy-bar { width: var(--w); transform-origin: left; animation: zy-grow 1.4s ${EASE} .7s both; }

    .zy-skel { background: linear-gradient(90deg, #f6f0e8 0%, #fdf9f4 50%, #f6f0e8 100%); background-size: 200% 100%; animation: zy-skel 1.6s ease-in-out infinite; }

    @media (prefers-reduced-motion: reduce) {
        .zy-rise, .zy-reveal, .zy-fade, .zy-viewer-img, .zy-heart-pop, .zy-bar { animation: none !important; opacity: 1 !important; transform: none !important; transition: none !important; }
        .zy-ring { display: none; }
        .zy-motion, .zy-motion * { transition-duration: 1ms !important; animation-duration: 1ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; }
    }
`;

const GlassButton = ({ onClick, label, pressed, children }) => (
    <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={pressed}
        className="zy-press cursor-pointer w-11 h-11 rounded-full bg-white/85 backdrop-blur-md text-(--color-green) shadow-[0_6px_20px_-8px_rgba(46,74,62,0.35)] flex items-center justify-center duration-300 hover:bg-(--color-green) hover:text-white"
    >
        {children}
    </button>
);

const StarRow = ({ rating, size = 16 }) => (
    <div className="flex gap-0.5 text-(--color-gold)" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={size} strokeWidth={1.5} fill={n <= rating ? "currentColor" : "none"} aria-hidden="true" />
        ))}
    </div>
);

const Spec = ({ icon, label, value }) => (
    <div className="flex items-start gap-3 min-w-0">
        <span className="mt-0.5 shrink-0 w-8 h-8 rounded-full border border-(--color-gold)/35 text-(--color-darkgold) flex items-center justify-center">
            {icon}
        </span>
        <div className="min-w-0">
            <dt className="title text-[9px] sm:text-[10px] uppercase tracking-[0.25em] text-gray-400">{label}</dt>
            <dd className="para text-sm text-gray-800 mt-0.5 wrap-break-word">{value || '—'}</dd>
        </div>
    </div>
);

const DeliveryItem = ({ icon, title, desc }) => (
    <div className="flex items-start gap-3">
        <span className="shrink-0 w-9 h-9 rounded-full bg-(--color-green)/5 text-(--color-green) flex items-center justify-center">{icon}</span>
        <div>
            <p className="title text-[10px] font-semibold uppercase tracking-[0.2em] text-(--color-green) mb-1">{title}</p>
            <p className="para text-xs text-gray-500 leading-relaxed">{desc}</p>
        </div>
    </div>
);

// Urgency tiers: critical (≤3) gold, warning (≤8) and healthy use the brand green
const StockMeter = ({ count }) => {
    if (!count && count !== 0) return null;

    if (count <= 0) {
        return (
            <div className="mt-8 flex items-center gap-3 py-3.5 px-5 rounded-full bg-gray-50 border border-gray-200">
                <span className="inline-block w-2 h-2 rounded-full bg-gray-400 shrink-0" />
                <span className="title text-gray-600 font-semibold text-[10px] uppercase tracking-[0.25em]">Out of Stock</span>
            </div>
        );
    }

    const MAX_STOCK_FOR_BAR = 20;
    const percentage = Math.min((count / MAX_STOCK_FOR_BAR) * 100, 100);
    const critical = count <= 3;
    const warning = count <= 8;
    const urgencyLabel = critical ? 'Almost gone' : warning ? 'Selling fast' : 'In stock';
    const tone = critical ? 'bg-(--color-gold)' : 'bg-(--color-green)';

    return (
        <div className="mt-8">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2 w-2 shrink-0">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-50 ${tone}`} />
                        <span className={`relative inline-flex rounded-full h-2 w-2 ${tone}`} />
                    </span>
                    <span className="para text-sm text-gray-700">
                        Only{' '}
                        <span className={`font-semibold ${critical ? 'text-amber-700' : 'text-(--color-green)'}`}>{count}</span>
                        {' '}left in stock
                    </span>
                </div>
                <span className="title text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.25em] text-(--color-darkgold)">
                    {urgencyLabel}
                </span>
            </div>
            <div className="mt-3 w-full h-0.75 rounded-full overflow-hidden bg-(--color-green)/10">
                <div className={`zy-bar h-full rounded-full ${tone}`} style={{ '--w': `${percentage}%` }} />
            </div>
            {critical && (
                <p className="para text-[11px] text-amber-700 mt-2">Order soon — this item is about to sell out.</p>
            )}
        </div>
    );
};
