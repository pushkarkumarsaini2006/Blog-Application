import { useContext } from "react";
import { LuMoon, LuSun } from "react-icons/lu";
import ThemeContext from "../context/themeContext";

const ThemeToggle = () => {
  const { resolvedTheme, toggleTheme } = useContext(ThemeContext);
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
    >
      {resolvedTheme === "dark" ? <LuSun aria-hidden="true" /> : <LuMoon aria-hidden="true" />}
      <span className="sr-only">Switch to {nextTheme} mode</span>
    </button>
  );
};

export default ThemeToggle;
