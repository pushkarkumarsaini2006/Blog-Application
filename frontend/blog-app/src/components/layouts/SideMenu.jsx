import React, { useContext } from "react";
import { BLOG_NAVBAR_DATA, SIDE_MENU_DATA } from "../../utils/data";
import { LuLogOut } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import CharAvatar from "../Cards/CharAvatar";
import { UserContext } from "../../context/userContext";
import ProfileImage from "../ProfileImage";

const SideMenu = ({ activeMenu, isBlogMenu, setOpenSideMenu }) => {
  const { user, setUser } = useContext(UserContext);
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  const menuData = (isBlogMenu ? BLOG_NAVBAR_DATA : SIDE_MENU_DATA).filter((item) => {
    if (!isBlogMenu) return true;
    if (item?.adminOnly && !isAdmin) return false;
    if (item?.hideForAdmin && isAdmin) return false;
    return true;
  });

  const handleClick = (route) => {
    if (route === "logout") {
      handelLogout();
      return;
    }

    setOpenSideMenu((prevState) => !prevState);
    navigate(route);
  };

  const handelLogout = () => {
    localStorage.clear();
    setUser(null);
    setOpenSideMenu((prevState) => !prevState);
    navigate("/");
  };

  return (
    <div className="w-64 min-h-[calc(100vh-76px)] bg-white border-r border-gray-200/50 p-5 sticky top-[76px] z-20">
      {user && (
        <div className="mb-8 flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-50 px-3 py-5">
          {user?.profileImageUrl ? (
            <ProfileImage
              src={user?.profileImageUrl || ""}
              alt={`Profile picture of ${user?.name || 'User'}`}
              size="w-20 h-20"
            />
          ) : (
            <CharAvatar
              fullName={user?.name || ""}
              width="w-20"
              height="h-20"
              style="text-xl"
            />
          )}

          <div>
            <h5 className="text-gray-950 font-semibold text-center leading-6 mt-1">
              {user.name || ""}
            </h5>

            <p className="text-[13px] font-medium text-gray-800 text-center">
              {user?.email || ""}
            </p>
          </div>
        </div>
      )}

      {menuData.map((item, index) => (
        <button
          key={`menu_${index}`}
          className={`w-full flex items-center gap-3 text-sm font-semibold ${
            activeMenu == item.label
              ? "text-white bg-linear-to-r from-sky-600 to-cyan-500 shadow-md shadow-sky-900/10"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          } py-3 px-4 rounded-xl mb-2 cursor-pointer transition-colors`}
          onClick={() => handleClick(item.path)}
        >
          <item.icon className="text-xl" />
          {item.label}
        </button>
      ))}

      {user && (
        <button
          className={`w-full flex items-center gap-4 text-[15px] py-3 px-6 rounded-lg mb-3 cursor-pointer`}
          onClick={() => handelLogout()}
        >
          <LuLogOut className="text-xl" />
          Logout
        </button>
      )}
    </div>
  );
};

export default SideMenu;
