import { ShieldAlert, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { EmptyState } from '../components/ui/States';
import { ToastProvider } from '../components/ui/Toast';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { CartProvider } from '../features/cart/CartContext';
import Account from '../pages/Account';
import AdminLayout from '../pages/admin/AdminLayout';
import Dashboard from '../pages/admin/Dashboard';
import AdminOrders from '../pages/admin/Orders';
import ProductForm from '../pages/admin/ProductForm';
import AdminProducts from '../pages/admin/Products';
import CartPage from '../pages/Cart';
import Checkout from '../pages/Checkout';
import Home from '../pages/Home';
import Login from '../pages/Login';
import OrderDetail from '../pages/OrderDetail';
import Orders from '../pages/Orders';
import ProductDetail from '../pages/ProductDetail';
import ProductList from '../pages/ProductList';

/** Client-side convenience only; every protected API call is checked on the server. */
function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (admin && user.role !== 'admin') {
    return (
      <div className="page">
        <EmptyState icon={ShieldAlert} title="Admins only" text="Your account does not have access to this area."><Link to="/" className="btn-primary">Back to store</Link></EmptyState>
      </div>
    );
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="products" element={<ProductList />} />
                <Route path="products/:slug" element={<ProductDetail />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="checkout" element={<Protected><Checkout /></Protected>} />
                <Route path="orders" element={<Protected><Orders /></Protected>} />
                <Route path="orders/:id" element={<Protected><OrderDetail /></Protected>} />
                <Route path="account" element={<Protected><Account /></Protected>} />
                <Route path="login" element={<Login key="login" mode="login" />} />
                <Route path="register" element={<Login key="register" mode="register" />} />
                <Route path="*" element={<div className="page"><EmptyState icon={SearchX} title="Page not found"><Link to="/" className="btn-primary">Go home</Link></EmptyState></div>} />
              </Route>
              <Route path="admin" element={<Protected admin><AdminLayout /></Protected>}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="products/new" element={<ProductForm />} />
                <Route path="products/:slug/edit" element={<ProductForm />} />
                <Route path="orders" element={<AdminOrders />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
