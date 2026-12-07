import express from 'express';
import {
  listProducts, getNewArrivals, getProductsByIds, searchProducts,
  getStock, analyzeImage, getProductDetails,
} from '../controllers/productController.js';

const productRouter = express.Router();

productRouter.get("/list", listProducts);
productRouter.get("/new-arrivals", getNewArrivals);
productRouter.get("/by-ids", getProductsByIds);
productRouter.get("/search", searchProducts);
productRouter.get("/stock/:id", getStock);
productRouter.post("/analyze", analyzeImage);
productRouter.get("/details/:id", getProductDetails);

export default productRouter;
