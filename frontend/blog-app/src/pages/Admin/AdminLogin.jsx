import React, { useState } from "react";

import { LuBookOpen } from "react-icons/lu";
import Login from "../../components/Auth/Login";
import SignUp from "../../components/Auth/SignUp";
import ThemeToggle from "../../components/ThemeToggle";

const AdminLogin = () => {
  const [currentPage, setCurrentPage] = useState("login");
  return (
    <div className="min-h-screen">
      <header className="site-header border-b border-gray-200/50 bg-white">
        <div className="container mx-auto flex min-h-[76px] items-center justify-between px-5">
          <a className="site-brand" href="/">
            <span className="site-brand-mark" aria-hidden="true">
              <LuBookOpen />
            </span>
            <span>Admin Studio</span>
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-76px)] max-w-7xl items-center gap-8 px-5 py-10 lg:grid-cols-2">
        <section className="hero-panel hidden lg:block">
          <p className="hero-eyebrow">Editorial workspace</p>
          <h1 className="hero-title mt-4 text-5xl">Ideas deserve a thoughtful home.</h1>
          <p className="hero-copy mt-5">
            Sign in to manage your writing, understand reader engagement, and
            keep the conversation moving.
          </p>
        </section>

        <section className="surface-card mx-auto w-full max-w-3xl overflow-hidden">
          {currentPage === "login" ? (
            <Login setCurrentPage={setCurrentPage} />
          ) : (
            <SignUp setCurrentPage={setCurrentPage} />
          )}
        </section>
      </main>
    </div>
  );
};

export default AdminLogin;
