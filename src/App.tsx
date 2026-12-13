import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";

import { Navbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";
import "bootstrap/dist/css/bootstrap.min.css";

import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { Cart } from "./components/cart/Cart";
import { Wishlist } from "./components/wishlist/Wishlist";
import Index from "./pages/Index";
import Shops from "./pages/Shops";
import Details from "./pages/Details";
import ScrollToTop from "./components/ScrollToTop";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Checkout from "./pages/Checkout";
import PaymentResult from "./pages/PaymentResult";
import { ShoppingAssistant } from "./components/chat/ShoppingAssistant";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />
      <ScrollToTop />
      <CartProvider>
        <WishlistProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/shops" element={<Shops />} />
            <Route path="/product/:productId" element={<Details />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route
              path="/order-confirmation/:orderId"
              element={<PaymentResult mode="cod" />}
            />
            <Route
              path="/payment/khalti/callback"
              element={<PaymentResult mode="khalti" />}
            />
            <Route
              path="/payment/esewa/success/:orderId"
              element={<PaymentResult mode="esewa-success" />}
            />
            <Route
              path="/payment/esewa/failure/:orderId"
              element={<PaymentResult mode="esewa-failure" />}
            />
          </Routes>
          <Footer />
          <Wishlist />
          <Cart />
          <ShoppingAssistant />
        </WishlistProvider>
      </CartProvider>
    </BrowserRouter>
  );
}


