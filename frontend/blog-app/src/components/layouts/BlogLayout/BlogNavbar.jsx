import React, { useContext, useState } from "react";
import { HiOutlineMenu, HiOutlineX } from "react-icons/hi";
import { Link } from "react-router-dom";
import { LuBookOpen, LuSearch } from "react-icons/lu";
import { BLOG_NAVBAR_DATA } from "../../../utils/data";

import SideMenu from "../SideMenu";
import { UserContext } from "../../../context/userContext";
import ProfileInfoCard from "../../Cards/ProfileInfoCard";
import Login from "../../Auth/Login";
import SignUp from "../../Auth/SignUp";
import Modal from "../../Modal";
import SearchBarPopup from "../../../pages/Blog/components/SearchBarPopup";
import ThemeToggle from "../../ThemeToggle";

const BlogNavbar = ({ activeMenu }) => {
  const { user, setOpenAuthForm } = useContext(UserContext);
  const [openSideMenu, setOpenSideMenu] = useState(false);
  const [openSearchBar, setOpenSearchBar] = useState(false);
  const isAdmin = user?.role === "admin";

  const blogNavItems = BLOG_NAVBAR_DATA.filter((item) => {
    if (item?.onlySideMenu) return false;
    if (item?.adminOnly && !isAdmin) return false;
    if (item?.hideForAdmin && isAdmin) return false;
    return true;
  });

  return (
    <>
      <header className="site-header sticky top-0 z-30 border-b border-gray-200/50 bg-white/95 backdrop-blur-xl">
        <div className="container mx-auto flex min-h-[76px] items-center justify-between gap-5 px-5">
          <div className="flex gap-5">
            <button
              className="block text-black -mt-1 md:hidden"
              onClick={() => {
                setOpenSideMenu(!openSideMenu);
              }}
              aria-label={openSideMenu ? "Close navigation menu" : "Open navigation menu"}
              title={openSideMenu ? "Close navigation menu" : "Open navigation menu"}
            >
              {openSideMenu ? (
                <HiOutlineX className="text-2xl" />
              ) : (
                <HiOutlineMenu className="text-2xl" />
              )}
            </button>

            <Link to="/">
              <span className="site-brand">
                <span className="site-brand-mark" aria-hidden="true">
                  <LuBookOpen />
                </span>
                <span>Blog Application</span>
              </span>
            </Link>
          </div>

          <nav className="site-nav hidden md:flex items-center">
            <ul className="flex items-center gap-7 list-none">
              {blogNavItems.map((item) => {
                return (
                  <li key={item.id}>
                    <Link 
                      to={item.path}
                      className={`text-sm font-semibold relative group cursor-pointer block py-2 ${
                        activeMenu === item.label ? "text-sky-700" : "text-slate-600"
                      }`}
                    >
                      {item.label}
                      <span
                        className={`absolute inset-x-0 bottom-0 h-0.5 bg-sky-600 transition-all duration-300 origin-left ${
                          activeMenu === item.label ? "scale-x-100" : "scale-x-0"
                        } group-hover:scale-x-100`}
                      ></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-3 md:gap-4">
            <ThemeToggle />
            <button
              className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 hover:text-sky-700 cursor-pointer"
              onClick={() => setOpenSearchBar(true)}
              aria-label="Open search"
              title="Search posts"
            >
              <LuSearch className="text-[22px]" />
            </button>

            {!user ? (
              <button
                className="flex items-center justify-center gap-3 bg-slate-950 text-xs md:text-sm font-semibold text-white px-5 md:px-6 py-2.5 rounded-full hover:bg-sky-700 transition-colors cursor-pointer"
                onClick={() => setOpenAuthForm(true)}
              >
                Login/SignUp
              </button>
            ) : (
              <div className="hidden md:block">
                <ProfileInfoCard />
              </div>
            )}
          </div>

          {openSideMenu && (
            <div className="fixed inset-x-0 top-[76px] bg-white shadow-xl md:hidden">
              <SideMenu
                activeMenu={activeMenu}
                isBlogMenu
                setOpenSideMenu={setOpenSideMenu}
              />
            </div>
          )}
        </div>
      </header>

      <AuthModel />
      <SearchBarPopup isOpen={openSearchBar} setIsOpen={setOpenSearchBar} />
    </>
  );
};

export default BlogNavbar;

const AuthModel = () => {
  const { openAuthForm, setOpenAuthForm } = useContext(UserContext);
  const [currentPage, setCurrentPage] = useState("login");

  return (
    <>
      <Modal
        isOpen={openAuthForm}
        onClose={() => {
          setOpenAuthForm(false);
          setCurrentPage("login");
        }}
        hideHeader
      >
        <div className="">
          {currentPage === "login" && <Login setCurrentPage={setCurrentPage} />}
          {currentPage === "signup" && (
            <SignUp setCurrentPage={setCurrentPage} />
          )}
        </div>
      </Modal>
    </>
  );
};
