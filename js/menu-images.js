/* Shared Mad Munch food photos.
   Database image_url is used first by each page. When it is empty, these
   exact same local assets are used in Admin, POS and Guest pages. */
(() => {
  "use strict";

  const imageFiles = {
    "cheeseburger": "cheeseburger.jpg",
    "chicken burger": "chicken-burger.jpg",
    "classic burger": "classic-burger.jpg",
    "brownie": "brownie.jpg",
    "chocolate cake": "chocolate-cake.jpg",
    "iced tea": "iced-tea.jpg",
    "lemonade": "lemonade.jpg",
    "carbonara": "carbonara.jpg",
    "spaghetti": "spaghetti.jpg",
    "chicken wings": "chicken-wings.jpg",
    "french fries": "french-fries.jpg"
  };

  function resolve(item = {}) {
    const name = String(item.name || "").trim().toLowerCase();
    const file = imageFiles[name];

    if (!file) return "";

    const inGuestFolder = /\/guest\//i.test(window.location.pathname);
    const folder = inGuestFolder
      ? "../assets/menu-items/"
      : "assets/menu-items/";

    return folder + file;
  }

  window.MadMunchImages = { resolve };
})();
