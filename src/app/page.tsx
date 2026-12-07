'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Facts from '@/components/Facts';
import Library from '@/components/Library';
import About from '@/components/About';
import Footer from '@/components/Footer';

export default function Home() {
  const [cartCount, setCartCount] = useState(0);

  return (
    <>
      <Header cartCount={cartCount} onCartClick={() => {}} />
      <main className="wrap">
        <Hero />
        <Facts />
        <Library onCartUpdate={setCartCount} />
        <About />
      </main>
      <Footer />
    </>
  );
}