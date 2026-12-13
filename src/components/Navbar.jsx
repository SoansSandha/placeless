import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./Button";
import logo from "../assets/logo.svg";

// {motion.bounce} from DESIGN.md
const bounce = { type: "spring", stiffness: 300, damping: 15 };

export function Navbar() {
  // The menu remembers the page it was opened on, so any navigation (a menu link,
  // the logo, the back button) closes it without an effect to reset it.
  const { pathname } = useLocation();
  const [openOnPath, setOpenOnPath] = useState(null);
  const menuOpen = openOnPath === pathname;
  const closeMenu = () => setOpenOnPath(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event) => { if (event.key === "Escape") setOpenOnPath(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="fixed top-4 left-4 right-4 z-50 px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between gap-3 max-w-[1200px] mx-auto bg-white/80 dark:bg-[#14163a]/80 backdrop-blur-[16px] border border-white/40 dark:border-white/10 rounded-[28px] shadow-xl"
    >
      <Link
        to="/"
        className="flex items-center gap-2 shrink-0 text-[20px] sm:text-[24px] font-bold tracking-[-0.5px] text-[#0d253d] dark:text-[#eef1fb]"
      >
        <img src={logo} alt="" className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
        <span>
          Placeless<span className="text-[#533afd]">.</span>
        </span>
      </Link>

      {/* Tablet and up: everything inline. */}
      <div className="hidden md:flex items-center gap-6">
        <Link
          to="/play/how-to-play"
          className="text-sm font-semibold text-[#273951] dark:text-[#c3cbe2] hover:text-[#533afd] dark:hover:text-[#b9b9f9] transition-colors"
        >
          Rules
        </Link>
        <ThemeToggle />
        <Link to="/play">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="bg-[#533afd] text-white rounded-full px-6 py-2.5 text-sm font-bold cursor-pointer shadow-lg shadow-[#533afd]/20"
          >
            Play Now
          </motion.button>
        </Link>
      </div>

      {/* Phones (< 768px, per DESIGN.md): a hamburger, because Rules, the theme
          toggle and Play Now don't fit beside the wordmark. */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        transition={bounce}
        onClick={() => setOpenOnPath(menuOpen ? null : pathname)}
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
        className="md:hidden w-10 h-10 shrink-0 rounded-full flex items-center justify-center border-2 border-[#e3e8ee] text-[#533afd] hover:border-[#533afd] dark:border-[#2a2d5c] dark:text-[#b9b9f9] dark:hover:border-[#665efd] cursor-pointer"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
          {menuOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
          )}
        </svg>
      </motion.button>

      {/* Solid, not translucent like the nav: a backdrop blur nested inside the
          nav's own blurred layer doesn't blur the page, so text would show through. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={bounce}
            className="md:hidden absolute top-full left-0 right-0 mt-2 p-3 flex flex-col gap-1 bg-white dark:bg-[#14163a] border border-[#e3e8ee] dark:border-white/10 rounded-[28px] shadow-xl"
          >
            <Link
              to="/play/how-to-play"
              onClick={closeMenu}
              className="px-4 py-3 rounded-2xl text-base font-semibold text-[#273951] dark:text-[#c3cbe2] hover:bg-[#f6f9fc] dark:hover:bg-[#1c1e54] transition-colors"
            >
              Rules
            </Link>
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="text-base font-semibold text-[#273951] dark:text-[#c3cbe2]">Theme</span>
              <ThemeToggle />
            </div>
            <Link to="/play" onClick={closeMenu} className="mt-1">
              <Button variant="primary" className="w-full font-bold">
                Play Now
              </Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
