import React, { useState } from "react";
import { HiOutlineMenu, HiOutlineX } from "react-icons/hi";
import { Link, useLocation } from "react-router-dom";
import { LuBookOpen } from "react-icons/lu";
import SideMenu from "./SideMenu";
import { ARIA_LABELS } from "../../utils/config";

import ThemeToggle from "../ThemeToggle";

const Navbar = ({ activeMenu }) => {
  const [openSideMenu, setOpenSideMenu] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "Admin Dashboard", path: "/admin/dashboard" },
  ];

  return <header className="site-header sticky top-0 z-30 border-b border-gray-200/50 bg-white/95 backdrop-blur-xl">
    <div className="flex min-h-[76px] items-center gap-5 px-5 md:px-8">
      <button
        className="block text-black -mt-1 lg:hidden"
        onClick={() => {
          setOpenSideMenu(!openSideMenu);
        }}
        aria-label={openSideMenu ? ARIA_LABELS.MENU_CLOSE : ARIA_LABELS.MENU_OPEN}
        title={openSideMenu ? ARIA_LABELS.MENU_CLOSE : ARIA_LABELS.MENU_OPEN}
      >
        {openSideMenu ? (
          <HiOutlineX className="text-2xl" />
        ) : (
          <HiOutlineMenu className="text-2xl" />
        )}
      </button>

      <Link to="/" className="shrink-0">
        <span className="site-brand">
          <span className="site-brand-mark" aria-hidden="true">
            <LuBookOpen />
          </span>
          <span>Admin Studio</span>
        </span>
      </Link>

      <div className="ml-auto hidden items-center gap-2 md:flex">
        {navLinks.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === "/admin/dashboard" && location.pathname.startsWith("/admin/edit/"));

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`text-sm font-medium px-3 py-1.5 rounded-full transition-colors ${
                isActive
                  ? "bg-sky-100 text-sky-800"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {openSideMenu && (
        <div className="fixed inset-x-0 top-[76px] bg-white shadow-xl lg:hidden">
          <SideMenu activeMenu={activeMenu} setOpenSideMenu={setOpenSideMenu} />
        </div>
      )}
      <ThemeToggle />
    </div>
    </header>
};

export default Navbar;
