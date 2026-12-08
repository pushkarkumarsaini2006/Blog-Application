import React, { useContext } from "react";
import { UserContext } from "../../context/userContext";
import Navbar from "./Navbar";
import SideMenu from "./SideMenu";
import Footer from "./Footer";

const DashboardLayout = ({ children, activeMenu }) => {
  const { user } = useContext(UserContext);
  return  <div className="min-h-screen">
      <Navbar activeMenu={activeMenu} />

      {user && (
        <div className="mx-auto flex max-w-[1680px]">
          <aside className="hidden shrink-0 lg:block">
            <SideMenu activeMenu={activeMenu} setOpenSideMenu={()=>{}} />
          </aside>

          <main className="min-w-0 grow px-4 pb-12 sm:px-6 lg:px-9">
            {children}
          </main>
        </div>
      )}

      <Footer />
    </div>
};

export default DashboardLayout;
