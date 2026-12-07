import React, { useContext, useEffect, useMemo, useRef } from 'react';
import { AiOutlineMinus, AiOutlinePlus } from 'react-icons/ai';
import { ShopContext } from '../config/ShopContext';
import { Link, useNavigate } from 'react-router-dom';
import { RxCross2 } from "react-icons/rx";
import { motion as Motion, AnimatePresence, MotionConfig } from "framer-motion";
import { IoWarningOutline, IoRocketOutline, IoCheckmarkCircle } from "react-icons/io5";
import { optimizeImage } from '../Utility/image';
import useCheckoutQuote from '../Utility/useCheckoutQuote';
import { PageLoader, LoadingImage } from '../Components/Motion';

const EASE_OUT = [0.22, 1, 0.36, 1];

const Cart = () => {
  const { currency, updateQuantity, cartLoading, user, authChecked } = useContext(ShopContext);
  const navigate = useNavigate();

  // Prices, stock limits, delivery fee and totals all come from the server
  const { quote, loading: quoteLoading, error: quoteError, refresh } = useCheckoutQuote();
  const loading = !authChecked || cartLoading || (user?.isLoggedIn && quoteLoading && !quote);

  // Items the server reports as no longer sold are removed from the bag once
  const removedUnavailable = useRef(new Set());
  useEffect(() => {
    (quote?.issues || [])
      .filter(issue => issue.type === 'unavailable' && !removedUnavailable.current.has(issue.productId))
      .forEach(issue => {
        removedUnavailable.current.add(issue.productId);
        updateQuantity(issue.productId, 0);
      });
  }, [quote, updateQuantity]);

  const validatedCart = useMemo(() => {
    const issuesById = new Map((quote?.issues || []).map(issue => [issue.productId, issue]));
    return (quote?.lines || []).map(line => {
      const issue = issuesById.get(line.productId);
      return {
        ...line,
        _id: line.productId,
        id: line.slug || line.productId,
        issue,
        isOutOfStock: issue?.type === 'out_of_stock',
        exceedsStock: issue?.type === 'insufficient_stock',
      };
    });
  }, [quote]);

  const hasOutOfStockItems = !quote?.canCheckout && validatedCart.length > 0;
  const subtotal = quote?.subtotal ?? 0;
  const shipping = quote?.deliveryFee ?? 0;
  const amountToFreeShipping = quote?.amountToFreeDelivery ?? 0;
  const total = quote ? quote.subtotal + quote.deliveryFee : 0;

  return (
    <MotionConfig reducedMotion="user">
    <div className="bg-(--color-green)/1 lg:pb-20 lg:pt-10 mt-20 lg:mt-20 pt-5 px-4 pb-20 md:px-10 lg:px-15">
      <h1 className="zy-rise text-2xl lg:text-4xl text-(--color-green) mb-8 other">My Cart</h1>

      {loading ? (
        <PageLoader label="Preparing your bag" className="min-h-[40vh]" />
      ) : (
        <>
          {validatedCart.length > 0 ? (
            <div className='flex flex-col lg:flex-row gap-10 w-full'>

              {/* Left Side: Cart Items */}
              <div className="w-full lg:w-2/3">
                <AnimatePresence initial={true}>
                  {validatedCart.map((item, index) => (
                    <Motion.div
                      key={item._id}
                      layout
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT, delay: Math.min(index, 6) * 0.07 } }}
                      exit={{ opacity: 0, x: -120, transition: { duration: 0.4, ease: EASE_OUT } }}
                      transition={{ layout: { duration: 0.5, ease: EASE_OUT } }}
                      className={`py-6 px-3 lg:px-5 border lg:border-t-0 lg:border-x-0 lg:border-b flex gap-4 md:gap-6 mb-4 lg:mb-0 rounded-lg lg:rounded-none transition-colors duration-300
                        ${item.isOutOfStock ? 'bg-red-50 border-red-200' : 'bg-white lg:bg-transparent border-gray-300'}`}
                    >
                      <Link to={`/product/${item.id}`} className="shrink-0 group relative">
                        <LoadingImage
                          loaderSize={44}
                          overlayClassName="rounded-lg"
                          src={optimizeImage(item.image, 400)}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className={`rounded-lg w-24 h-24 md:w-32 md:h-32 lg:w-[25vh] lg:h-auto object-cover ${item.isOutOfStock ? 'opacity-50' : ''}`}
                        />
                        {item.isOutOfStock && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded">SOLD OUT</span>
                          </div>
                        )}
                      </Link>

                      <div className="w-full flex flex-col pt-2">
                        <div className="flex justify-between">
                          <div className="flex flex-col space-y-2 lg:space-y-3">
                            <h3 className="text-sm md:text-base lg:text-lg font-base para leading-tight hover:underline">
                              <Link to={`/product/${item.id}`}>{item.title}</Link>
                            </h3>
                            {item.isOutOfStock ? (
                              <p className="text-red-600 text-xs font-bold flex items-center gap-1">
                                <IoWarningOutline size={16} /> Remove this item to proceed.
                              </p>
                            ) : item.exceedsStock ? (
                              <p className="text-red-600 text-xs font-bold flex items-center gap-1">
                                <IoWarningOutline size={16} /> {item.issue?.message || `Only ${item.maxQuantity} available. Please reduce the quantity.`}
                              </p>
                            ) : item.material ? (
                              <p className="text-gray-500 text-[10px] md:text-[12px] lg:text-sm mb-4">
                                <span className='border rounded-full px-2 lg:px-3 border-gray-300'>Material: {item.material}</span>
                              </p>
                            ) : null}
                          </div>
                          <button onClick={() => updateQuantity(item._id, 0)} aria-label={`Remove ${item.title} from bag`} className="text-gray-500 cursor-pointer hover:text-black hover:rotate-90 active:scale-90 transition-all duration-300 p-1">
                            <RxCross2 size={22} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-auto">
                          <div className="flex flex-col items-start gap-1">
                            <div className={`flex items-center border rounded-lg px-1 lg:px-2 py-1 ${item.isOutOfStock || item.exceedsStock ? 'border-red-200 bg-red-100/50' : 'border-gray-300'}`}>
                              <button
                                onClick={() => updateQuantity(item._id, item.exceedsStock ? item.maxQuantity : item.quantity - 1)}
                                disabled={item.quantity <= 1 || item.isOutOfStock}
                                aria-label="Decrease quantity"
                                className="p-1 lg:p-2 cursor-pointer rounded-md transition-all duration-200 hover:bg-gray-100 active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                                <AiOutlineMinus size={14} />
                              </button>
                              <span className="px-3 lg:px-4 font-semibold text-sm lg:text-base min-w-[2.5ch] text-center overflow-hidden"><span key={item.quantity} className="zy-num-pop">{item.quantity}</span></span>
                              <button
                                onClick={() => updateQuantity(item._id, item.quantity + 1)}
                                disabled={item.isOutOfStock || item.quantity >= item.maxQuantity}
                                aria-label="Increase quantity"
                                className="p-1 lg:p-2 cursor-pointer rounded-md transition-all duration-200 hover:bg-gray-100 active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                                <AiOutlinePlus size={14} />
                              </button>
                            </div>
                            {!item.isOutOfStock && !item.exceedsStock && item.availableStock <= 5 && (
                              <span className="text-[10px] lg:text-xs text-amber-700 font-medium">Only {item.availableStock} left</span>
                            )}
                          </div>
                          <div className={`text-right text-base lg:text-lg font-semibold ${item.isOutOfStock ? 'text-gray-400 line-through' : ''}`}>
                            {currency}{item.lineTotal}
                          </div>
                        </div>
                      </div>
                    </Motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Right Side: Order Summary */}
              <div className='w-full lg:w-1/3 zy-rise' style={{ '--d': '200ms' }}>
                <div className="border bg-white border-gray-300 px-5 py-6 lg:sticky lg:top-25 rounded-lg shadow-sm">
                  <p className='text-lg lg:text-xl para pb-5 border-b border-gray-300'>Order Summary</p>

                  {/* --- DYNAMIC SHIPPING NUDGE --- */}
                  <div className="mt-4">
                    {amountToFreeShipping <= 0 ? (
                      <div className="flex items-center gap-2 text-green-700 bg-green-50 p-3 rounded-md text-xs lg:text-sm font-medium border border-green-100">
                        <IoCheckmarkCircle size={18} />
                        You've unlocked FREE SHIPPING!
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-gray-700 bg-gray-50 p-3 rounded-md text-xs lg:text-sm border border-gray-200">
                        <IoRocketOutline size={18} className="text-(--color-gold)" />
                        Add <span className="font-bold">{currency}{amountToFreeShipping}</span> more to get <span className="font-bold text-green-600">FREE SHIPPING</span>
                      </div>
                    )}
                  </div>

                  <div className='py-5 para space-y-3 border-b border-gray-300'>
                    <div className="flex justify-between text-gray-600 text-sm lg:text-base">
                      <span>Subtotal</span>
                      <span>{currency}{subtotal}</span>
                    </div>
                    <div className="flex justify-between text-gray-600 text-sm lg:text-base">
                      <span>Shipping Fee</span>
                      <span className={shipping === 0 ? "text-green-600 font-bold" : ""}>
                        {shipping === 0 ? "FREE" : `${currency}${shipping}`}
                      </span>
                    </div>
                    <span className='flex gap-2 items-center uppercase text-[12px] text-gray-500 para'>
                      <lord-icon
                        src="https://cdn.lordicon.com/cukgelaw.json"
                        trigger="loop"
                        state="loop-cycle"
                        style={{ width: "20px", height: "20px" }}
                        >
                      </lord-icon>
                        <p>Get exciting offers upon this order</p>
                    </span>
                  </div>

                  <div className="flex justify-between py-4 para text-lg lg:text-xl">
                    <span className='font-semibold'>TOTAL</span>
                    <span className='font-semibold text-(--color-green)'>{currency}{total}</span>
                  </div>

                  {quoteError && (
                    <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg mb-4 text-amber-800 text-xs flex justify-between items-center gap-2">
                      <span>{quoteError}</span>
                      <button type="button" onClick={refresh} className="underline font-semibold shrink-0">Retry</button>
                    </div>
                  )}

                  {/* Stock Warning */}
                  {hasOutOfStockItems && (
                    <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4 text-red-700 text-xs">
                      Please remove out-of-stock items or reduce quantities to continue.
                    </div>
                  )}

                  <button
                    onClick={() => !hasOutOfStockItems && !quoteLoading && navigate('/place-order')}
                    disabled={hasOutOfStockItems || quoteLoading}
                    className={`w-full py-3 my-3 rounded-lg font-bold tracking-widest transition-all duration-500 
                        ${hasOutOfStockItems
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                        : 'cursor-pointer bg-(--color-green) hover:bg-(--color-gold) hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] text-white'}`}
                  >
                    {hasOutOfStockItems ? 'FIX CART TO CHECKOUT' : 'PROCEED TO CHECKOUT'}
                  </button>

                  <div className='flex items-center justify-center gap-2 text-[10px] lg:text-sm text-gray-500 mt-2'>
                    <img className='size-3.5 opacity-50' src={"./images/lock.png"} alt="lock" />
                    Secure checkout • SSL encrypted
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <Motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE_OUT }} className="text-center py-20 para">
              <h2 className="text-2xl text-gray-400">Your cart is empty</h2>
              {!user?.isLoggedIn && (
                <p className="text-sm text-gray-500 mt-2">
                  <Link to="/login" state={{ from: { pathname: '/cart' } }} className="text-(--color-green) underline">Log in</Link> to see the items in your bag.
                </p>
              )}
              <Link to="/" className="text-(--color-green) underline mt-4 inline-block">Discover our exquisite collection</Link>
            </Motion.div>
          )}
        </>
      )}
    </div>
    </MotionConfig>
  );
};

export default Cart;