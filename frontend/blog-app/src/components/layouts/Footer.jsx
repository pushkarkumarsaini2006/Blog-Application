import React from "react";

const Footer = () => {
  return (
    <footer className="mt-16 border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-center text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <span className="font-semibold text-slate-900">Blog Application</span>
        <span>Thoughtful writing for the people building what’s next.</span>
        <span>Learn something every day.</span>
      </div>
    </footer>
  );
};

export default Footer;
